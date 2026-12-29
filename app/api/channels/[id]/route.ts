import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getUserId } from "@/lib/auth";
import { getChannel, getChannelVideos } from "@/lib/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const channel = getChannel(params.id);
  if (!channel) return NextResponse.json({ error: "Channel not found" }, { status: 404 });

  const videos = getChannelVideos(params.id);
  let isSubscribed = false;
  let isOwner = false;
  const userId = getUserId();
  if (userId) {
    isSubscribed = !!db
      .prepare("select 1 from subscriptions where channel_id = ? and user_id = ?")
      .get(params.id, userId);
    isOwner = !!db.prepare("select 1 from channels where id = ? and user_id = ?").get(params.id, userId);
  }
  return NextResponse.json({ channel, videos, isSubscribed, isOwner });
}
