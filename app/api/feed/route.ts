import { NextResponse } from "next/server";
import { listFeed } from "@/lib/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const category = url.searchParams.get("category");
  const sort = url.searchParams.get("sort") || "new";
  const videos = listFeed(category, sort);
  return NextResponse.json({ videos });
}
