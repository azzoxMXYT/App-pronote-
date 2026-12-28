import { NextResponse } from "next/server";
import db from "@/lib/db";
import { verifyPassword, createSessionToken, SESSION_COOKIE } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });

  const email = (body.email || "").trim().toLowerCase();
  const password = body.password || "";

  const user = db
    .prepare("select id, password_hash, display_name from users where email = ?")
    .get(email) as any;
  if (!user || !verifyPassword(password, user.password_hash))
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });

  const token = createSessionToken(user.id);
  const res = NextResponse.json({ ok: true, user: { id: user.id, displayName: user.display_name } });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
