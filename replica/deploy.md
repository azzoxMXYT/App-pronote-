# Deploy: preflight result

**Verdict: NOT READY. Do not deploy yet.** Blocking items are listed below. The user has to give the go.

## Preflight, run today (2026-12-28)

| Check | Command | Result |
| --- | --- | --- |
| Tests | `npx playwright test` | **39 passed, 0 failed** (3 runs) |
| Must-have parity | `parity.py replica/features.csv` | **16 of 16 must-haves done**, score 85.5 / 100 |
| Rebrand sweep | `sweep.py <app paths> --config replica/brand.json` | **Clean** |
| Listing lint | `listing.py replica/launch/listing.json` | **0 errors, 0 warnings** |
| Production build | `npm run build` | **Passes** |
| Open S1 bugs | `replica/bugs.md` | **None open** (B01 and B02 fixed) |
| Open S2 bugs | `replica/bugs.md` | **None reproduced** |

## Blocking, by hand (the skill's rules)

| Item | Status |
| --- | --- |
| Privacy policy page, listing every processor | **Missing.** Needs a lawyer or a template reviewed by one. |
| Terms page | **Missing.** Same as above. |
| Account deletion works | **Missing.** Not built. The user needs to be able to delete the account, not just videos. |
| Favicon, page titles, OG image are ours | **Partly.** Titles are ours. No favicon and no OG image yet. |
| Cookie banner | Not needed while only the essential session cookie is used. Re-check if analytics is added. |
| Session secret | **Must be set** in production (`SESSION_SECRET`). The app refuses to start without it. |
| Database | **SQLite file on local disk.** No backups, no separate production database. Needs a decision: keep SQLite on a persistent volume with backups, or move to Postgres. |
| Uploads on disk | Stored in `uploads/` on the same machine. Needs persistent storage and backups. |
| Error tracking and uptime | **None.** |
| Login rate limiting | **None.** Brute force possible (see bugs.md, to check). |
| Monitoring alert to the user | **None.** |

## Production configuration (when the go is given)

Environment variables, names only. Values are set by the user in the host, never in the repository:

- `SESSION_SECRET`: random, at least 32 bytes. Generate with `openssl rand -hex 32`. Lose it and all sessions end.
- `NODE_ENV=production` (set by the host).
- Node 22.x: the database driver is `node:sqlite`, experimental in Node 22. Pin the version.

## Host and domain (the user does these steps)

Default host: Vercel. It runs Next.js, but the SQLite file and the uploads folder need persistent disks. Vercel's functions do not keep local files between requests. **This means the default host does not fit the current storage design.** Options: a VPS (Hetzner, Fly.io with a volume, Render with a disk) or moving storage to object storage and the database to Postgres.

When the host is chosen, the user buys the domain and sets these records (values come from the host's dashboard):

| Record | Name | Value |
| --- | --- | --- |
| A | @ | host IP |
| CNAME | www | host target |
| TXT | @ | host verification, if asked |

Email records (SPF, DKIM, DMARC) only when the app sends email. It does not yet (no verification or reset emails).

## What I will not do

- Buy a domain, enter a card, create accounts, or paste any live key. The user does those steps.
- Deploy with an open blocker above.

## Next decision for the user

1. Approve the host and storage approach (see options above).
2. Decide the database: SQLite with backups, or Postgres.
3. Approve the legal pages to be written with a lawyer, and account deletion to be built.
4. Choose the final name (Steadyhall is the working choice; trademark checks still to run).

Once those are done, re-run the preflight commands above and bring the results back for a go.
