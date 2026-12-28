import { NextResponse } from "next/server";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import db, { UPLOAD_DIR, THUMB_DIR } from "@/lib/db";
import { getUserId } from "@/lib/auth";
import { listFeed } from "@/lib/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 300 * 1024 * 1024;

export async function GET(req: Request) {
  const url = new URL(req.url);
  if (url.searchParams.get("mine")) {
    const userId = getUserId();
    if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    const rows = db
      .prepare(
        `select v.id, v.title, v.description, v.thumbnail_url, v.views, v.category, v.created_at, v.status,
                c.handle, u.display_name as channel_name, u.avatar_url as channel_avatar
         from videos v join channels c on c.id = v.channel_id join users u on u.id = c.user_id
         where c.user_id = ? order by v.created_at desc`
      )
      .all(userId) as any[];
    return NextResponse.json({ videos: rows });
  }
  const category = url.searchParams.get("category");
  const sort = url.searchParams.get("sort") || "new";
  return NextResponse.json({ videos: listFeed(category, sort) });
}

export async function POST(req: Request) {
  const userId = getUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const channel = db.prepare("select id from channels where user_id = ?").get(userId) as any;
  if (!channel) return NextResponse.json({ error: "Channel not found" }, { status: 400 });

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Video file required" }, { status: 400 });
  if (file.size > MAX_BYTES)
    return NextResponse.json({ error: "File too large (max 300MB)" }, { status: 413 });

  let ext = ".mp4";
  const type = file.type || "";
  if (type.includes("webm")) ext = ".webm";
  else if (type.includes("quicktime") || type.includes("mov")) ext = ".mov";

  const title = (form.get("title") as string || "").trim();
  const description = (form.get("description") as string || "").trim();
  const category = (form.get("category") as string || "All").trim() || "All";
  if (!title) return NextResponse.json({ error: "Title is required" }, { status: 400 });

  // Duration is measured client-side from the video metadata; clamp to a sane range.
  const duration = Math.min(Math.max(Math.round(Number(form.get("duration")) || 0), 0), 6 * 3600);

  const id = crypto.randomUUID();
  const filename = id + ext;
  const buf = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(path.join(UPLOAD_DIR, filename), buf);

  let thumbnailUrl: string | null = null;
  const thumb = form.get("thumbnail");
  if (thumb instanceof File && thumb.size > 0) {
    const tbuf = Buffer.from(await thumb.arrayBuffer());
    fs.writeFileSync(path.join(THUMB_DIR, id + ".jpg"), tbuf);
    thumbnailUrl = `/api/videos/${id}/thumb`;
  }

  db.prepare(
    `insert into videos (id, channel_id, title, description, filename, thumbnail_url, duration_seconds, category, status)
     values (?,?,?,?,?,?,?,?,?)`
  ).run(id, channel.id, title, description, filename, thumbnailUrl, duration, category, "ready");

  return NextResponse.json({ ok: true, id, video: { id, title } });
}
