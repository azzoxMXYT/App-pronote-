import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { Readable } from "stream";
import { UPLOAD_DIR } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function contentTypeFor(ext: string): string {
  if (ext.endsWith(".webm")) return "video/webm";
  if (ext.endsWith(".mov")) return "video/quicktime";
  return "video/mp4";
}

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const files = fs.readdirSync(UPLOAD_DIR).filter((f) => f.startsWith(params.id + "."));
  if (files.length === 0) return new Response("Not found", { status: 404 });
  const filePath = path.join(UPLOAD_DIR, files[0]);
  const stat = fs.statSync(filePath);
  const size = stat.size;
  const type = contentTypeFor(files[0]);

  const range = req.headers.get("range");
  if (range) {
    const m = /bytes=(\d*)-(\d*)/.exec(range);
    let start = m && m[1] ? parseInt(m[1], 10) : 0;
    let end = m && m[2] ? parseInt(m[2], 10) : size - 1;
    if (Number.isNaN(end) || end >= size) end = size - 1;
    if (start > end) start = end;
    const chunk = end - start + 1;
    const stream = fs.createReadStream(filePath, { start, end });
    return new Response(Readable.toWeb(stream) as any, {
      status: 206,
      headers: {
        "Content-Range": `bytes ${start}-${end}/${size}`,
        "Accept-Ranges": "bytes",
        "Content-Length": String(chunk),
        "Content-Type": type,
        "Cache-Control": "no-store",
      },
    });
  }

  const stream = fs.createReadStream(filePath);
  return new Response(Readable.toWeb(stream) as any, {
    status: 200,
    headers: {
      "Content-Length": String(size),
      "Content-Type": type,
      "Accept-Ranges": "bytes",
      "Cache-Control": "no-store",
    },
  });
}
