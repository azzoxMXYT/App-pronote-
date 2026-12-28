# Recon map: YouTube (web) — clone scoped to the core loop

Scope: browse & watch videos, search, upload, channels, like/comment/subscribe.
For: a clean-room YouTube-style video sharing app the user can run and extend.
Date: 2026-12-27

> Clean-room notice: we rebuild the *features and flows*, not the content, the
> catalogue, the logo, the copy or the private APIs. All videos in the clone are
> uploaded by its own users. The product is rebranded before launch.

## Sources

| # | source | URL | notes |
| --- | --- | --- | --- |
| 1 | product overview | https://en.wikipedia.org/wiki/YouTube | public feature list, history |
| 2 | help center | https://support.google.com/youtube | watch, upload, channel, comments |
| 3 | developer/API docs | https://developers.google.com/youtube/v3/docs | public data model (videos, channels, playlists) |
| 4 | own account walkthrough | n/a (no account used; public only) | flows inferred from public product knowledge |

## Core loop

A visitor browses a feed of videos, opens one to watch, and can sign up to
upload their own videos, subscribe to channels, like and comment.

## Screens

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S01 | Home feed | `/` | grid of videos + category chips | video cards, category bar, search bar | empty (no videos), loading, filled, mobile |
| S02 | Watch page | `/watch?v=<id>` | play video + metadata + comments | player, actions (like/share), comments, related list | loading, playing, no-related, comments-empty |
| S03 | Search results | `/search?q=<q>` | filtered video grid | search bar, result count, video cards | no-results, filled |
| S04 | Channel page | `/channel/<id>` | a creator's videos + about | banner, avatar, subscribe btn, video grid | empty, filled |
| S05 | Sign up | `/register` | create account | email/password form, validation | error, success |
| S06 | Sign in | `/login` | authenticate | email/password form | error (bad creds), success |
| S07 | Upload | `/upload` (auth) | publish a video | file picker, title/desc, thumbnail, progress | idle, uploading, error, done |
| S08 | Video manage / Studio-lite | `/manage` (auth) | list my uploads, delete | table, delete btn | empty, filled |
| S09 | Account / profile menu | top-right avatar | switch account, sign out | dropdown | — |

## Flows

```
F01 Watch a video
    S01 -> S02 (click card)
    happy path clicks: 1 (open) + play
    edge: video deleted, video still processing, slow connection

F02 Browse by category
    S01 (click chip) -> S01 filtered
    happy path clicks: 1
    edge: category empty

F03 Search
    S01/S02 (type + enter) -> S03
    happy path clicks: 2
    edge: no results, typo

F04 Sign up then upload
    S05 -> S06 -> S07 (pick file, fill, submit) -> S02
    happy path clicks: ~6
    edge: email taken, upload too large, unsupported type

F05 Subscribe to a channel
    S02/S04 (click subscribe) -> state toggles
    happy path clicks: 1
    edge: not signed in (redirect to login)

F06 Like & comment
    S02 (like) ; S02 (comment + post)
    happy path clicks: 2
    edge: not signed in, empty comment

F07 Delete my video
    S08 (delete) -> confirm -> removed
    happy path clicks: 2
    edge: not owner (blocked)
```

## Components

| component | variants | states | used on |
| --- | --- | --- | --- |
| VideoCard | grid, list, related | default, hover | S01, S02, S03, S04 |
| CategoryBar | — | active, inactive | S01 |
| SearchBar | header | default, focused | S01, S02, S03 |
| Player | — | loading, playing, error | S02 |
| ActionRow | like, share, save | on, off | S02 |
| CommentBox | input, list | empty, filled, posting | S02 |
| Button | primary, secondary, ghost, danger | default, hover, disabled, loading | all |
| Avatar | sm, md, lg | default | S02, S04, S08 |
| Modal | confirm | open, closed | S07, S08 |
| Dropdown | account | open, closed | S09 |

## Inferred data model

```
User       id, email (unique), password_hash, display_name, avatar_url,
           created_at
           evidence: S05/S06 forms, S04 channel owner
           confidence: high

Channel    id, user_id (fk users), handle (unique), description,
           banner_url, subscriber_count, created_at
           evidence: S04, S02 uploader
           confidence: high

Video      id, channel_id (fk channels), title, description, filename,
           thumbnail_url, duration_seconds, views, category, status
           (processing|ready|blocked), created_at
           evidence: S01 cards, S02 watch, S07 upload
           confidence: high

Like       video_id (fk videos), user_id (fk users), value (1|-1),
           unique(video_id, user_id)
           evidence: S02 like/dislike
           confidence: high

Comment    id, video_id (fk videos), user_id (fk users), body,
           created_at
           evidence: S02 comments
           confidence: high

Subscription channel_id (fk channels), user_id (fk users),
           unique(channel_id, user_id)
           evidence: S05 subscribe
           confidence: high

View       video_id (fk videos), viewer_id (fk users null), watched_at
           evidence: S02 view count
           confidence: medium

Relationship: User 1-1 Channel; Channel 1-n Video; User n-n Video via Like;
User n-n Channel via Subscription; Video 1-n Comment; Video 1-n View.
```

## Feature matrix

See `features.csv`. Must: 14, should: 7, could: 5, skip: 6.

## Out of scope (cannot or should not be cloned)

- **The content catalogue** — every video must be uploaded by clone users.
- **Live streaming / Premieres** — realtime infra; could later.
- **Shorts** — separate vertical format; could later.
- **ML recommendations** — replaced by recency + category + popularity ranking.
- **Ads / monetisation / YouTube Premium** — not rebuilding the business.
- **Studio analytics, copyright claims, partner programmes** — network/licensing.
- **The trademark, logo, and "YouTube" name** — clone is rebranded.

## Size

Screens 9, flows 7, entities 7. Hard parts: video storage + range streaming,
upload size limits, feed ranking, realtime view counts (kept simple). Size: **L**
(a quarter if full; we ship the core loop in this session).
