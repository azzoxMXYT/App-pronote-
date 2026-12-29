# Test plan: Steadyhall (ReTube build)

Source flows: `replica/recon.md` F01 to F07. Specs live in `e2e/`. Run with:

```bash
FFMPEG=<path> scripts/make-test-media.sh     # synthetic test video, once
npm run build && SESSION_SECRET=<random> npx next start -p 3000
npx playwright test          # 39 tests, desktop 1440x900
```

Every test fails on: any 5xx response, any console error (except the expected 4xx a test
declares), and any serious or critical axe violation (WCAG 2.0/2.1 A and AA).

Last run: **39 passed, 0 failed** (run 3 times, stable).

| Flow | Spec | Cases automated | Result |
| --- | --- | --- | --- |
| F01 watch | `f01-watch.spec.ts` | F01-H1/H2 open from feed, player, metadata, axe. F01-E1 unknown id. F01-E2 view counter. F01-E3 Range 206 | pass |
| F02 browse | `f02-browse.spec.ts` | F02-H1 category filter, F02-H2 sort, F02-E1 empty category, F02-N1 stable order for same-second uploads | pass |
| F03 search | `f03-search.spec.ts` | F03-H1 header search, F03-E1 blank query, F03-E2 no results, F03-E3 accents and emoji, F03-E4 SQL-looking input | pass |
| F04 sign up, upload | `f04-signup-upload.spec.ts` | F04-H1/H2 sign up and upload, F04-N1 wrong password, F04-N2 duplicate email, F04-N3 non-video file, F04-E1 signed-out upload, F04-E2 double click publishes once | pass |
| F05 subscribe | `f05-subscribe.spec.ts` | F05-H1/H2 subscribe and count, F05-E2 signed-out, F05-E3 owner sees no subscribe button | pass |
| F06 like, comment | `f06-like-comment.spec.ts` | F06-H1 like toggle, F06-H2 comment posted, F06-E1 blank comment blocked, F06-E2 signed-out vote, F06-E3/E4 long and emoji text | pass |
| F07 delete | `f07-delete.spec.ts` | F07-H1 owner deletes, F07-E1 cancel keeps it, F07-S1 other user gets 403, F07-E2 signed-out manage | pass |
| Security | `security.spec.ts` | S1 forged cookie with the old default secret is rejected; S1b cookie is HttpOnly and SameSite=Lax | pass (S1 failed before the fix) |
| Smoke | `smoke.spec.ts` | Every public screen loads and passes axe | pass |

## Edge cases not yet automated (to check by hand)

- Two tabs signed in as different users at once.
- Expired session (30 days) and cookie cleared mid-flow.
- Slow network and offline during upload (progress bar and retry).
- Uploading a real 300 MB file (only small files tested).
- Playback of WebM and MOV files in Safari and Firefox (only MP4 is tested).
- Mobile width (390 px): header fits (checked by screenshot), but no automated run at that width.
- Keyboard-only walk through upload and comments.
- Screen reader labels (axe passes; real reader not tried).
- Time zones and daylight saving (timeAgo uses ISO timestamps; not tested across zones).
- Account deletion: not built, so not tested (see deploy.md).
