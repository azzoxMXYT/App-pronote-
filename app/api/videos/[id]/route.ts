import { NextResponse } from "next/server";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import db, { UPLOAD_DIR, THUMB_DIR } from "@/lib/db";
import { getUserId } from "@/lib/auth";
import { getVideo, getRelated, listComments } from "@/lib/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const video = getVideo(params.id);
  if (!video) return NextResponse.json({ error: "Video not found" }, { status: 404 });

  db.prepare("update videos set views = views + 1 where id = ?").run(params.id);
  db.prepare("insert into views (id, video_id, viewer_id) values (?,?,?)").run(
    crypto.randomUUID(),
    params.id,
    getUserId()
  );

  const comments = listComments(params.id);
  let isLiked = 0;
  let isSubscribed = false;
  let isOwner = false;
  const userId = getUserId();
  if (userId) {
    const like = db
      .prepare("select value from likes where video_id = ? and user_id = ?")
      .get(params.id, userId) as any;
    isLiked = like ? like.value : 0;
    isSubscribed = !!db
      .prepare("select 1 from subscriptions where channel_id = ? and user_id = ?")
      .get(video.channelId, userId);
    isOwner = !!db
      .prepare("select 1 from channels where id = ? and user_id = ?")
      .get(video.channelId, userId);
  }
  const related = getRelated(video.id, video.category);
  return NextResponse.json({
    video: { ...video, views: video.views + 1 },
    comments,
    related,
    isLiked,
    isSubscribed,
    isOwner,
  });
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const userId = getUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const video = db
    .prepare(
      "select v.id, v.channel_id, v.filename from videos v join channels c on c.id = v.channel_id where v.id = ?"
    )
    .get(params.id) as any;
  if (!video) return NextResponse.json({ error: "Video not found" }, { status: 404 });
  const owner = db.prepare("select 1 from channels where id = ? and user_id = ?").get(video.channel_id, userId);
  if (!owner) return NextResponse.json({ error: "Not allowed" }, { status: 403 });

  db.prepare("delete from videos where id = ?").run(params.id);
  for (const p of [
    path.join(UPLOAD_DIR, video.filename),
    path.join(THUMB_DIR, params.id + ".jpg"),
  ]) {
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }
  return NextResponse.json({ ok: true });
}
