import db from "./db";

// Shared SELECT: every video row joined to its channel + like/comment counts.
const VIDEO_SELECT = `
  select v.id, v.title, v.description, v.thumbnail_url, v.duration_seconds,
         v.views, v.category, v.status, v.created_at, v.channel_id,
         c.handle, u.display_name as channel_name, u.avatar_url as channel_avatar,
         c.subscriber_count as channel_subs,
         (select count(*) from likes l where l.video_id = v.id and l.value = 1) as like_count,
         (select count(*) from likes l where l.video_id = v.id and l.value = -1) as dislike_count,
         (select count(*) from comments cm where cm.video_id = v.id) as comment_count
  from videos v
  join channels c on c.id = v.channel_id
  join users u on u.id = c.user_id
  where v.status = 'ready'
`;

export type VideoView = {
  id: string;
  title: string;
  description: string | null;
  thumbnailUrl: string | null;
  durationSeconds: number;
  views: number;
  category: string;
  status: string;
  createdAt: string;
  channelId: string;
  handle: string;
  channelName: string;
  channelAvatar: string | null;
  channelSubs: number;
  likeCount: number;
  dislikeCount: number;
  commentCount: number;
};

function mapVideo(row: any): VideoView {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    thumbnailUrl: row.thumbnail_url,
    durationSeconds: row.duration_seconds,
    views: row.views,
    category: row.category,
    status: row.status,
    createdAt: row.created_at,
    channelId: row.channel_id,
    handle: row.handle,
    channelName: row.channel_name,
    channelAvatar: row.channel_avatar,
    channelSubs: row.channel_subs,
    likeCount: row.like_count,
    dislikeCount: row.dislike_count,
    commentCount: row.comment_count,
  };
}

export function listFeed(category: string | null, sort: string): VideoView[] {
  let sql = VIDEO_SELECT;
  const params: any[] = [];
  if (category && category !== "All") {
    sql += " and v.category = ?";
    params.push(category);
  }
  if (sort === "popular") {
    sql += " order by v.views desc, v.created_at desc, v.rowid desc limit 60";
  } else if (sort === "old") {
    sql += " order by v.created_at asc, v.rowid asc limit 60";
  } else {
    sql += " order by v.created_at desc, v.rowid desc limit 60";
  }
  return (db.prepare(sql).all(...params) as any[]).map(mapVideo);
}

export function searchVideos(q: string): VideoView[] {
  const sql = `${VIDEO_SELECT} and (v.title like ? or v.description like ?) order by v.views desc limit 60`;
  const like = `%${q}%`;
  return (db.prepare(sql).all(like, like) as any[]).map(mapVideo);
}

export function getVideo(id: string): VideoView | null {
  const row = db.prepare(`${VIDEO_SELECT} and v.id = ?`).get(id) as any;
  return row ? mapVideo(row) : null;
}

export function getRelated(id: string, category: string): VideoView[] {
  const sql = `${VIDEO_SELECT} and v.id != ? and v.category = ? order by v.views desc limit 12`;
  let rows = db.prepare(sql).all(id, category) as any[];
  if (rows.length < 12) {
    const more = db
      .prepare(`${VIDEO_SELECT} and v.id != ? and v.category != ? order by v.views desc limit ?`)
      .all(id, category, 12 - rows.length) as any[];
    rows = rows.concat(more);
  }
  return rows.map(mapVideo);
}

export function getChannelVideos(channelId: string): VideoView[] {
  const sql = `${VIDEO_SELECT} and v.channel_id = ? order by v.created_at desc limit 60`;
  return (db.prepare(sql).all(channelId) as any[]).map(mapVideo);
}

export function getChannel(channelId: string) {
  const row = db
    .prepare(
      `select c.id, c.user_id, c.handle, c.description, c.banner_url, c.subscriber_count, c.created_at,
              u.display_name, u.avatar_url
       from channels c join users u on u.id = c.user_id where c.id = ?`
    )
    .get(channelId) as any;
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    handle: row.handle,
    description: row.description,
    bannerUrl: row.banner_url,
    subscriberCount: row.subscriber_count,
    createdAt: row.created_at,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
  };
}

export function listComments(videoId: string) {
  const sql = `select cm.id, cm.body, cm.created_at, u.display_name, u.avatar_url, u.id as user_id
               from comments cm join users u on u.id = cm.user_id
               where cm.video_id = ? order by cm.created_at desc limit 200`;
  return (db.prepare(sql).all(videoId) as any[]).map((r) => ({
    id: r.id,
    body: r.body,
    createdAt: r.created_at,
    displayName: r.display_name,
    avatarUrl: r.avatar_url,
    userId: r.user_id,
  }));
}
