export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET() {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ user: null });
  const channel = db
    .prepare("select id, handle from channels where user_id = ?")
    .get(user.id) as any;
  return NextResponse.json({ user: { ...user, channelId: channel?.id, handle: channel?.handle } });
}
