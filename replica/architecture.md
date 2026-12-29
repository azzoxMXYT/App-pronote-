# Architecture: YouTube-style video app (clean-room clone)

Stack in one line: **Next.js 14 (App Router) + TypeScript + Tailwind, SQLite
via better-sqlite3, cookie sessions, local file storage, one process.**

## Stack choices (with why)

| layer | choice | why |
| --- | --- | --- |
| web app | Next.js 14 App Router + TS | one server = one preview port; SSR feed; recommended by the pack |
| styling | Tailwind CSS + tokens from replica-design | fast, utility-first, matches design step |
| database | SQLite via `better-sqlite3` | zero external service, file-based, native build works here |
| data layer | raw SQL helpers (no ORM) | small surface, full control of queries + indexes |
| auth | signed httpOnly cookie session + `bcryptjs` | stateless, no extra service; pure-JS hashing (no native build) |
| files | local `uploads/` dir, served with Range support | lets the HTML5 player seek; no cloud bucket needed |
| video | native HTML5 `<video>`, poster = thumbnail | no transcoding in v1 |
| hosting | `next start` on 0.0.0.0 | single process for the preview proxy |

## Schema (`replica/schema.sql`)

SQLite. Times stored as TEXT ISO-8601 UTC. IDs are UUID v4 strings.

- `users`: id, email unique, password_hash, display_name, avatar_url, created_at
- `channels`: id, user_id fk, handle unique, description, banner_url, subscriber_count, created_at
- `videos`: id, channel_id fk, title, description, filename, thumbnail_url, duration_seconds, views, category, status, created_at
- `likes`: (video_id, user_id) pk, value in (1,-1)
- `comments`: id, video_id fk, user_id fk, body, created_at
- `subscriptions`: (channel_id, user_id) pk
- `views`: id, video_id fk, viewer_id nullable, watched_at

Indexes on every FK and every column we filter/sort (created_at, category,
views, subscriber_count). `on delete cascade` from channel→video, video→
likes/comments/subscriptions/views, user→channel.

## API (route handlers under `app/api`)

```
POST /api/auth/register   | create user + channel          | anon     | email,pw,name -> session
POST /api/auth/login      | verify, set cookie             | anon     | email,pw -> session
POST /api/auth/logout     | clear cookie                   | any      | ->
GET  /api/feed            | home grid (category, sort)     | anon     | ?category&sort -> videos[]
GET  /api/search          | search by q                    | anon     | ?q -> videos[]
GET  /api/videos/:id      | watch page data + related      | anon     | -> video, channel, comments, related
POST /api/videos          | upload (multipart)             | owner    | video file + meta -> video
DELETE /api/videos/:id    | delete own video               | owner    | ->
POST /api/videos/:id/like | toggle like/dislike            | any      | {value} -> counts
POST /api/videos/:id/comments | post comment               | any      | {body} -> comment
GET  /api/channels/:id    | channel + its videos           | anon     | -> channel, videos[]
POST /api/channels/:id/subscribe | toggle sub               | any      | -> subscriber_count
GET  /api/me              | current user + channel         | any      | ->
GET  /api/videos/:id/stream | range-enabled video stream   | anon     | Range -> bytes (served from /uploads)
GET  /api/videos/:id/thumb  | thumbnail                    | anon     | ->
```

Webhooks: none. Background jobs: a nightly-ish "trending" view is computed
on read via the ranking expression (no job needed in v1).

## Parts that bite

- **Range streaming**: browsers seek; must return 206 + Content-Range for
  partial requests or the player stutters. Implemented in the stream route.
- **Upload size**: cap at 300 MB, reject non-mp4/webm, before buffering.
- **Concurrency**: SQLite is single-writer; all writes go through one helper,
  WAL mode on. Fine at demo scale.
- **View count races**: increment with a transaction; not perfectly accurate
  at scale, acceptable for v1.
- **Auth**: httpOnly cookie, constant-time compare (bcrypt), no JWT needed.
- **GDPR**: delete-user cascade removes videos/comments/likes.
- **Trademark**: product is rebranded before launch (replica-brand + sweep).

## Build order

1. **Vertical slice**: register → upload → watch (proves stack + storage).
2. **Must-haves**: feed, categories, search, like, comment, subscribe, channel.
3. **Should-haves**: ranking, delete, about, avatar, share.
4. **Entrepreneur fixes** once reviews are in.

Tables: 7. Routes: ~16. Riskiest: range streaming, upload limits, feed
ranking. Next step: `/replica-design`.

## Implementation deviation: SQLite driver

The design specified `better-sqlite3`. In the build sandbox its native build could not download Node headers (nodejs.org is not on the allowed host list), so the app uses Node 22's built-in `node:sqlite` (`DatabaseSync`) instead. Same schema (`replica/schema.sql`), same SQL, zero native dependencies. `node:sqlite` is marked experimental in Node 22 and prints an ExperimentalWarning at startup; pin Node 22.x in deployment and re-evaluate when it is stable.
