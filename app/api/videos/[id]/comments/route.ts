import { NextResponse } from "next/server";
import crypto from "crypto";
import db from "@/lib/db";
import { getUserId } from "@/lib/auth";
import { listComments } from "@/lib/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: { id: string } }) {
  return NextResponse.json({ comments: listComments(params.id) });
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const userId = getUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const text = (body?.body || "").trim();
  if (!text) return NextResponse.json({ error: "Comment cannot be empty" }, { status: 400 });

  const exists = db.prepare("select id from videos where id = ?").get(params.id);
  if (!exists) return NextResponse.json({ error: "Video not found" }, { status: 404 });

  const id = crypto.randomUUID();
  db.prepare("insert into comments (id, video_id, user_id, body) values (?,?,?,?)").run(
    id,
    params.id,
    userId,
    text
  );
  return NextResponse.json({ ok: true, id });
}
