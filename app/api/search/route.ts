import { NextResponse } from "next/server";
import { searchVideos } from "@/lib/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") || "").trim();
  if (!q) return NextResponse.json({ videos: [] });
  const videos = searchVideos(q);
  return NextResponse.json({ videos, query: q });
}
