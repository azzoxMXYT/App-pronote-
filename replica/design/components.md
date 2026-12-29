# Component specs (YouTube-style clone)

Button
  variants  primary (accent bg, on-accent), secondary (surface-2 bg, text), ghost (transparent, text), danger (danger text)
  sizes     sm 32px, md 40px, lg 48px
  states    default, hover, active, focus-visible (2px ring accent-text), disabled, loading
  tokens    radius pill (primary) / md (others), font sm/600
  a11y      real <button>, visible focus, loading keeps label
  used on   S02, S05, S06, S07, S08, S09

VideoCard
  parts     thumbnail (16:9, radius card), duration badge, title (2-line clamp), channel, views·age
  states    default, hover (lift), loading skeleton
  used on   S01, S02 (related), S03, S04

SearchBar
  parts     input (radius pill, surface-2, border-input focus), search icon button
  states    default, focused (ring), empty query
  used on   header (S01,S02,S03)

Player
  parts     HTML5 <video poster=thumb>, controls, Range stream
  states    loading, playing, error (poster + message)
  used on   S02

ActionRow
  parts     like / dislike, share, save
  states    on (accent-text), off (text-muted); like toggles value
  used on   S02

CommentBox
  parts     avatar, textarea, post button; list of comments (avatar, name, body, age)
  states    empty, filled, posting (disabled)
  used on   S02

CategoryBar
  parts     horizontal chips; "All" + topics
  states    active (surface-2 bg), inactive
  used on   S01

Modal
  parts     overlay (bg/60), panel (surface, radius lg, shadow pop)
  states    open, closed (unmount)
  used on   S07 (upload confirm), S08 (delete confirm)

Avatar
  parts     circle, initial fallback when no image
  sizes     sm 24, md 36, lg 80
  used on   S02, S04, S08, comments
