import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getUserId } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const userId = getUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const value = body?.value === -1 ? -1 : 1;

  const existing = db
    .prepare("select value from likes where video_id = ? and user_id = ?")
    .get(params.id, userId) as any;

  if (existing && existing.value === value) {
    db.prepare("delete from likes where video_id = ? and user_id = ?").run(params.id, userId);
  } else {
    db.prepare(
      "insert into likes (video_id, user_id, value) values (?,?,?) on conflict(video_id, user_id) do update set value = excluded.value"
    ).run(params.id, userId, value);
  }

  const counts = db
    .prepare(
      "select coalesce(sum(case when value = 1 then 1 else 0 end),0) as likes, coalesce(sum(case when value = -1 then 1 else 0 end),0) as dislikes from likes where video_id = ?"
    )
    .get(params.id) as any;
  return NextResponse.json({ ok: true, likes: counts.likes, dislikes: counts.dislikes });
}
