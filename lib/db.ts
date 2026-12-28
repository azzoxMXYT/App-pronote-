import { DatabaseSync } from "node:sqlite";
import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const UPLOAD_DIR = path.join(process.cwd(), "uploads");
const THUMB_DIR = path.join(UPLOAD_DIR, "thumbs");

for (const d of [DATA_DIR, UPLOAD_DIR, THUMB_DIR]) {
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
}

const db = new DatabaseSync(path.join(DATA_DIR, "app.db"));
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");

// Apply schema idempotently.
const schema = fs.readFileSync(path.join(process.cwd(), "replica", "schema.sql"), "utf8");
db.exec(schema);

export default db;
export { UPLOAD_DIR, THUMB_DIR, DATA_DIR };
