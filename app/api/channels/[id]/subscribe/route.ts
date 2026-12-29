import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getUserId } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const userId = getUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const channel = db.prepare("select id from channels where id = ?").get(params.id) as any;
  if (!channel) return NextResponse.json({ error: "Channel not found" }, { status: 404 });

  const existing = db
    .prepare("select 1 from subscriptions where channel_id = ? and user_id = ?")
    .get(params.id, userId);
  let subscribed: boolean;
  if (existing) {
    db.prepare("delete from subscriptions where channel_id = ? and user_id = ?").run(params.id, userId);
    db.prepare("update channels set subscriber_count = subscriber_count - 1 where id = ?").run(params.id);
    subscribed = false;
  } else {
    db.prepare("insert into subscriptions (channel_id, user_id) values (?,?)").run(params.id, userId);
    db.prepare("update channels set subscriber_count = subscriber_count + 1 where id = ?").run(params.id);
    subscribed = true;
  }
  const row = db.prepare("select subscriber_count from channels where id = ?").get(params.id) as any;
  return NextResponse.json({ ok: true, subscribed, subscriberCount: row.subscriber_count });
}
