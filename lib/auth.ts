import crypto from "crypto";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import db from "./db";

const SECRET = process.env.SESSION_SECRET || "dev-secret-change-me-please";
export const SESSION_COOKIE = "rt_session";

function sign(value: string): string {
  const sig = crypto.createHmac("sha256", SECRET).update(value).digest("base64url");
  return `${value}.${sig}`;
}

function unsign(signed: string): string | null {
  const idx = signed.lastIndexOf(".");
  if (idx < 0) return null;
  const value = signed.slice(0, idx);
  const sig = signed.slice(idx + 1);
  const expected = crypto.createHmac("sha256", SECRET).update(value).digest("base64url");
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
