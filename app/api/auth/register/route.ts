import { NextResponse } from "next/server";
import crypto from "crypto";
import db from "@/lib/db";
import {
  hashPassword,
  isValidEmail,
  createSessionToken,
  SESSION_COOKIE,
} from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });

  const email = (body.email || "").trim().toLowerCase();
  const password = body.password || "";
  const displayName = (body.displayName || "").trim();

  if (!isValidEmail(email))
    return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
  if (password.length < 6)
    return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
  if (!displayName)
    return NextResponse.json({ error: "Display name is required" }, { status: 400 });

  const existing = db.prepare("select id from users where email = ?").get(email);
  if (existing)
    return NextResponse.json({ error: "This email is already registered" }, { status: 409 });

  const userId = crypto.randomUUID();
  const channelId = crypto.randomUUID();
  const slug = displayName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const handle = `${slug || "user"}-${userId.slice(0, 4)}`;

  db.exec("BEGIN");
  try {
    db.prepare("insert into users (id, email, password_hash, display_name) values (?,?,?,?)").run(
      userId,
      email,
      hashPassword(password),
      displayName
    );
    db.prepare("insert into channels (id, user_id, handle, description) values (?,?,?,?)").run(
      channelId,
      userId,
      handle,
      `${displayName}'s channel`
    );
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  const token = createSessionToken(userId);
  const res = NextResponse.json({ ok: true, user: { id: userId, displayName, handle } });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
