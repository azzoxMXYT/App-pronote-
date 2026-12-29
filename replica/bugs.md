# Bugs

Format: ID, severity (S1 to S4, from replica-test), status, the steps that reproduced it,
the fix commit. Only reproduced bugs are listed. Suspicions are in the "to check" section.

## Fixed

| ID | Sev | Found by | Steps to reproduce | Expected | Actual | Fix |
| --- | --- | --- | --- | --- | --- | --- |
| B01 | S1 | manual API run | Load `/api/feed` after a video is uploaded | Feed lists videos | 500: `no such column: c.display_name` (channel table has no name column) | join `users` for display name (commit b18d1c6) |
| B02 | S1 | manual API run | Forge a session cookie signed with the default secret from the source, using any real user id | Request rejected | Accepted: the secret fell back to a string in `lib/auth.ts`, so any account could be taken over | Secret required in production (startup-time error); random key in `data/` in development; cookie `Secure` in production. Test `security.spec.ts` S1 |
| B03 | S3 | manual, browser check | Upload 2 videos in the same second, open Newest | Latest upload first | Order was arbitrary | `rowid` tie-break in feed queries. Test F02-N1 |
| B04 | S3 | axe | Open the home page | Sort control has a name | `select-name` critical: no accessible name | `aria-label="Sort videos"` |
| B05 | S3 | axe | Open sign in or sign up | Inline links distinguishable | Links rely on colour only (`link-in-text-block`) | Underline links in running text |
| B07 | S3 | manual | Upload a video | Duration shown on card | Always 0:00 (duration never saved) | Client sends duration from metadata; server clamps it |
| B08 | S4 | browser check | Open the manage page while signed out | No protected call | Console 401 from `/api/videos?mine=1` | Check `/api/me` first. Test F07-E2 |
| B09 | S4 | browser check | Look at search and like buttons on a machine without an emoji font | Icons visible | Empty boxes | Inline SVG icons; `aria-label` "Like" and "Dislike" |
| B10 | S4 | browser check | Open the app at 390 px | Header fits | "Sign up" cut off, search squeezed | Brand text hidden below 640 px, search shrinks |
| B11 | S4 | test run 2 | Click a video card, then navigate | No console error | "Failed to fetch RSC payload" from prefetch aborted by navigation | `prefetch={false}` on content links |
| B12 | S4 | test run | Visit `/` with several videos | Stable test | Test F02-E1 assumed "Food" empty but another test uploads there | Test fixed (dependency between tests, not an app bug) |

## Open

| ID | Sev | Steps | Expected | Actual | Plan |
| --- | --- | --- | --- | --- | --- |
| B06 | S3 | Reload a watch page 3 times as the same user | Views count once per viewer | Each load adds a view | Add a view dedupe per viewer and time window, before launch |

## To check (suspected, not reproduced)

- Thumbnail placeholder: cards without a thumbnail show a title on a gradient. Looks fine, but a real frame or the uploader's picture would be better.
- Session cookie `Secure` flag only applies in production: confirm over HTTPS on the real domain.
- Large uploads (close to 300 MB): memory use, since the whole file is read into a buffer in `POST /api/videos`. Likely a risk: stream to disk instead.
- Delete a video while its stream is playing: the stream may error. Not tested.
- Comments and video titles are plain text, rendered by React (no HTML injection expected). Not tested with `<script>` input.
- Login rate limiting: none. Brute force is possible.
