# Pricing

## What the original charges (read 2026-12-28)

Source: the public Premium page, read in the browser tool on 2026-12-28. Prices change, re-read before using them.
URL: https://www.youtube.com/premium

| Plan | Price read | Notes on the page |
| --- | --- | --- |
| Premium individual | $15.99 / month, or $159.99 / year | Annual is "save 15% vs monthly" and does not renew automatically |
| Premium Lite | $8.99 / month | Ad-free on most non-music content; ads may still appear when searching or browsing |
| Family | $26.99 / month | Up to 5 members aged 13+ |
| Student | $8.99 / month | Verification required |

Free trial: 1 month for $0 for eligible new members.

## What users said about price and billing

From `replica/feedback.md` (sample of 12, 2 sources; thin):

- "Today alone, I’ve hit four paywalls on content. ... I can only watch if I pay $10 a month" (App Store, 1 star). The price quoted in the review was $10 a month at the time of writing, which differs from the page read above. Both are from the sources, not verified.

Only one billing complaint in the sample. Not enough to set a price from.

## Our position

- Steadyhall has no paid features yet, so there is nothing to charge for. Early access is free.
- Do not match the original's tiers. Their Lite tier shows that "ad-free" is a paid feature for them; in this clone there are no ads at all, so ad-free cannot be a paid perk.
- Model to test with the first creators: free to upload and watch, with a paid tier only if we add something people ask for (for example, larger upload limits or custom channel branding). Neither is built.
- Two tiers at most, named by who they are for. Not decided. The user chooses.
- Billing rules to build before any charge: one-click cancel, a renewal reminder email, no surprise changes.

## Stripe products to create (when the user decides)

None yet. When a paid tier is chosen, the user creates the product and price in Stripe, and this file is updated with the price IDs.
