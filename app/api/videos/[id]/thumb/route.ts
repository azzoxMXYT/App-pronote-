import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { THUMB_DIR } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const p = path.join(THUMB_DIR, params.id + ".jpg");
  if (!fs.existsSync(p)) return new Response("Not found", { status: 404 });
  const buf = fs.readFileSync(p);
  return new NextResponse(buf, {
    status: 200,
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600" },
  });
}
