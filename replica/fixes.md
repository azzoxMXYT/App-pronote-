# Feedback, fixes and angle

Sources and sample: `replica/feedback.md` (12 reviews, 2 sources: App Store RSS and Hacker News, 9 with star ratings).
**Sample is small and mostly one source. Read every theme below as a direction to test, not a trend.**
Sources not read yet: Google Play, G2, Capterra, Trustpilot, Reddit, the original's roadmap board and changelog.

## 1. What they hate

1. **Ads and interruptions**: 4 reviews (App Store x3, Hacker News x1; 2 sources). "So many advertisements you can barely enjoy a video." (App Store, 1 star) https://itunes.apple.com/us/reviews/id837600265 · "Just more and more commercial interruptions" (App Store, 1 star) https://itunes.apple.com/us/reviews/id236099636
2. **Paywalls on content**: 1 review. "Today alone, I’ve hit four paywalls on content." https://itunes.apple.com/us/reviews/id1749345670 (thin)
3. **Sign-in and account problems**: 2 reviews plus one Hacker News note on settings behind login. "So idk what happened but y'all think I'm a kid but I tried to sign in but it won't like me" https://itunes.apple.com/us/reviews/id1934516577 · "The most annoying thing to me is that they require you to be logged in to disable Annotations and other settings." https://news.ycombinator.com/item?id=8729670 (thin)
4. **Updates that make it worse**: 1 review. "I despise updating this app" https://itunes.apple.com/us/reviews/id426382201 (thin)

## 2. What is missing

- A feature removed without notice: "Please bring back the Gemini button!" https://itunes.apple.com/us/reviews/id1580738176 (1 review, thin). Lesson: do not remove features silently.
- Settings without a login: "disable Annotations and other settings" (Hacker News, thin).

## 3. What is unsolved

- Creators who are blocked by an account check before they can post longer videos: "I don’t get to post videos that are 15 minutes or longer" https://itunes.apple.com/us/reviews/id1898076674 (1 review, thin). Our app has no length limit beyond 300 MB and no verification step.
- People who want to watch without ads at all: covered by theme 1, not a separate job.

## Fix plan

| # | Fix | Size | Skill | Evidence | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | No ad slots anywhere in the app (policy, not a feature) | S | - | theme 1 | done by design: there are no ads |
| 2 | Plain-language sign-in and upload errors | S | replica-build | theme 3 | partly: the sign-in message is plain; upload errors are plain. No recovery step yet |
| 3 | Never remove a feature without notice (changelog on the home page) | M | replica-build | "bring back" review | not built |
| 4 | Turn comments off per video | S | replica-build | HN settings complaint | not built (row in features.csv, `could`) |
| 5 | Account recovery (forgot password) | M | replica-backend | theme 3 | not built; blocks launch for real users |

Rows added to `replica/features.csv` with `original = no` (so they do not count in parity): plain errors, ad-free policy, comments off per video.

## Angle

Three options, each grounded in a theme:

- For viewers who are tired of interruptions and want to watch and talk about videos in peace, Steadyhall is a plain place to share videos, with nothing inserted into them. Evidence: theme 1, 4 reviews across 2 sources (thin).
- For creators who want to share a video without a paywall between them and their viewers, Steadyhall is a free place to upload, with no paywall on your own content. Evidence: theme 2, 1 review (thin).
- For people who get stuck when signing in and want to be told what went wrong, Steadyhall explains sign-in failures in plain words. Evidence: theme 3, 3 reviews across 2 sources (thin).

**Recommended: the first option.** It has the most evidence, and the product already has the property (no ads in this app). Confirm with more sources before building the brand on it.

Do not put the original's name in the app name, ads or store listing. A factual comparison page is a legal question for a lawyer.
