# Brand

## Name

Chosen: **Steadyhall**. Replaces the placeholder "ReTube" everywhere in the app (title, header, package name).

Checks, honest status. "Run" means done today with the result. "To run" means the user must do it; nothing is marked available without a run.

| Candidate | Result of a quick web search (2026-12-28) | Status |
| --- | --- | --- |
| Clearreel | An established video creator brand in Australia on Vimeo and Facebook | Rejected |
| Pinreel | An animated-video app with a large App Store presence | Rejected (too close in sound and category) |
| Steadyhall | No direct conflict in the search results shown (GatherHall and Jumpshare came up, both different) | Chosen, screening only |

Only 3 of the 20 candidates planned were generated and screened. The rest are not done.

| Check | Steadyhall | Status |
| --- | --- | --- |
| US trademark (USPTO, classes 9 and 42) | | to run |
| EU trademark (EUIPO) | | to run |
| Canada, global (WIPO) | | to run |
| Domain (`steadyhall.com` and others) | | to run |
| App Store and Google Play name search | | to run |
| Handles (X, Instagram, TikTok, GitHub) | | to run |
| Web search "Steadyhall video" | | to run |

These are screening checks, not legal clearance. A trademark lawyer should search before money is spent on the name.

## Palette

Tokens in `replica/design/tokens.json`, indigo accent `#4f46e5` (buttons) and `#818cf8` (links on dark). Primary hue is a different family from the original's red. Contrast check: 12 pairs, 0 failures (`contrast.py`).

Original brand colours are in `replica/brand.json` so the sweep catches any that survive: `#ff0000`, `#cc0000`, and two common UI greys.

## Logo brief

- Idea: a plain play mark inside a hall-shaped frame, pointing to a calm room where videos are shared.
- Type: symbol plus wordmark.
- Must work at 16 px (favicon) and at 1024 px (iOS app icon, no transparency).
- Deliverables: SVG, 1024x1024 app icon (no transparency), favicon set, social image 1200x630.
- Must not resemble the original's mark: no red rounded rectangle, no white triangle inside it. Put the original's logo next to the drafts and check.
- Current stand-in: a text "►" in indigo. Replace before launch.

## Voice

Three words: **calm, plain, honest.**
- Calm, not cold: short sentences, no exclamation marks.
- Plain, not flat: say what happened, then what to do.
- Honest, not apologetic: no fake proof, no "trusted by".

Five do and don't pairs:
1. Do: "Nothing here yet. Be the first to share a video." Don't: "No videos found!"
2. Do: "Invalid email or password." Don't: "Oops! Something went wrong."
3. Do: "Delete this video? You can’t undo this." Don't: "Are you sure you want to proceed?"
4. Do: "Sign in to share a video." Don't: "Please log in to continue."
5. Do: "This video isn’t here anymore." Don't: "404 Not Found."

Rewritten strings in the app: empty feed, upload prompt, video unavailable, delete confirm, sign-in to upload, manage empty state, page title and description.

## Sweep

```bash
python3 replica-skill/replica-brand/sweep.py app components lib e2e package.json next.config.js tailwind.config.ts --config replica/brand.json
```
Result: clean for all app paths. The sweep also reports matches in the skill folder (which mentions Google and others in legitimate text) and in `replica/` (planning documents, which mention the original by name by design). Those are not shipped to users, but the `replica/` folder is in the repository. Decide before a public repo: remove the planning folder, or keep it private.
