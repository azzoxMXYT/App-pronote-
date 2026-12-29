-- Clean-room YouTube-style clone schema (SQLite)

pragma foreign_keys = on;
pragma journal_mode = WAL;

create table if not exists users (
  id            text primary key,
  email         text not null unique,
  password_hash text not null,
  display_name  text not null,
  avatar_url    text,
  created_at    text not null default (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

create table if not exists channels (
  id                text primary key,
  user_id           text not null references users(id) on delete cascade,
  handle            text not null unique,
  description       text,
  banner_url        text,
  subscriber_count  integer not null default 0,
  created_at        text not null default (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
create index if not exists idx_channels_user on channels(user_id);

create table if not exists videos (
  id               text primary key,
  channel_id       text not null references channels(id) on delete cascade,
  title            text not null,
  description      text,
  filename         text not null,
  thumbnail_url    text,
  duration_seconds integer not null default 0,
  views            integer not null default 0,
  category         text not null default 'All',
  status           text not null default 'ready'
                   check (status in ('processing','ready','blocked')),
  created_at       text not null default (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
create index if not exists idx_videos_channel on videos(channel_id);
create index if not exists idx_videos_category on videos(category);
create index if not exists idx_videos_created on videos(created_at desc);
create index if not exists idx_videos_views on videos(views desc);

create table if not exists likes (
  video_id text not null references videos(id) on delete cascade,
  user_id  text not null references users(id) on delete cascade,
  value    integer not null check (value in (1,-1)),
  primary key (video_id, user_id)
);
create index if not exists idx_likes_user on likes(user_id);

create table if not exists comments (
  id         text primary key,
  video_id   text not null references videos(id) on delete cascade,
  user_id    text not null references users(id) on delete cascade,
  body       text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
create index if not exists idx_comments_video on comments(video_id, created_at desc);

create table if not exists subscriptions (
  channel_id text not null references channels(id) on delete cascade,
  user_id    text not null references users(id) on delete cascade,
  primary key (channel_id, user_id)
);
create index if not exists idx_subs_channel on subscriptions(channel_id);
create index if not exists idx_subs_user on subscriptions(user_id);

create table if not exists views (
  id         text primary key,
  video_id   text not null references videos(id) on delete cascade,
  viewer_id  text references users(id) on delete set null,
  watched_at text not null default (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
create index if not exists idx_views_video on views(video_id);
