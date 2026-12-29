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

export type CurrentUser = {
  id: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
  channelId?: string;
  handle?: string;
};
