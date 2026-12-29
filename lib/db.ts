import { DatabaseSync } from "node:sqlite";
import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const UPLOAD_DIR = path.join(process.cwd(), "uploads");
const THUMB_DIR = path.join(UPLOAD_DIR, "thumbs");

// Nothing is opened or created at import time. `next build` loads these modules to read
// route config, and a build must not touch the database or write to disk.
let real: DatabaseSync | null = null;

function open(): DatabaseSync {
  if (real) return real;
  for (const d of [DATA_DIR, UPLOAD_DIR, THUMB_DIR]) {
    if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
  }
  const conn = new DatabaseSync(path.join(DATA_DIR, "app.db"));
  conn.exec("PRAGMA journal_mode = WAL");
  conn.exec("PRAGMA foreign_keys = ON");
  // Apply schema idempotently.
  const schema = fs.readFileSync(path.join(process.cwd(), "replica", "schema.sql"), "utf8");
  conn.exec(schema);
  real = conn;
  return conn;
}

// Opens the database on first use; methods are bound to the real connection.
const db = new Proxy({} as DatabaseSync, {
  get(_target, prop) {
    const conn = open() as unknown as Record<string | symbol, unknown>;
    const value = conn[prop];
    return typeof value === "function" ? (value as Function).bind(conn) : value;
  },
});

export default db;
export { UPLOAD_DIR, THUMB_DIR, DATA_DIR };
