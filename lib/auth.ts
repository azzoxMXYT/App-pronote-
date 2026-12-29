import crypto from "crypto";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import db from "./db";

import fs from "fs";
import path from "path";
import { DATA_DIR } from "./db";

// The signing key must never be a value written in the source code: anyone who can read the
// repository could forge a session for any user. Production refuses to start without it.
// In development a random key is generated once and kept in data/ (which is not committed).
function loadSecret(): string {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  const file = path.join(DATA_DIR, "session-secret");
  if (fs.existsSync(file)) return fs.readFileSync(file, "utf8").trim();
  const secret = crypto.randomBytes(32).toString("hex");
  fs.writeFileSync(file, secret, { mode: 0o600 });
  return secret;
}

// Refuse to start in production without a key. This check does no file or database work, so it is
// safe at import time; `next build` is exempt because it never serves sessions.
if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build" && !process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET must be set in production");
}

let cachedSecret: string | null = null;
// Loaded on first use so that importing this module (e.g. during `next build`) has no side effects.
function getSecret(): string {
  if (cachedSecret === null) cachedSecret = loadSecret();
  return cachedSecret;
}
export const SESSION_COOKIE = "rt_session";
export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 30,
};

function sign(value: string): string {
  const sig = crypto.createHmac("sha256", getSecret()).update(value).digest("base64url");
  return `${value}.${sig}`;
}

function unsign(signed: string): string | null {
  const idx = signed.lastIndexOf(".");
  if (idx < 0) return null;
  const value = signed.slice(0, idx);
  const sig = signed.slice(idx + 1);
  const expected = crypto.createHmac("sha256", getSecret()).update(value).digest("base64url");
  try {
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected)) ? value : null;
  } catch {
    return null;
  }
}

export function createSessionToken(userId: string): string {
  return sign(userId);
}

export function getUserId(): string | null {
  const c = cookies().get(SESSION_COOKIE)?.value;
  if (!c) return null;
  return unsign(c);
}

export function getCurrentUser(): {
  id: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
} | null {
  const id = getUserId();
  if (!id) return null;
  const u = db
    .prepare("select id, email, display_name, avatar_url from users where id = ?")
    .get(id) as any;
  return u || null;
}

export function hashPassword(pw: string): string {
  return bcrypt.hashSync(pw, 10);
}

export function verifyPassword(pw: string, hash: string): boolean {
  return bcrypt.compareSync(pw, hash);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
