"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Avatar from "@/components/Avatar";
import VideoCard from "@/components/VideoCard";
import { formatCount } from "@/lib/format";
import type { VideoView } from "@/lib/types";

type Channel = {
  id: string;
  handle: string;
  description: string | null;
  subscriberCount: number;
  displayName: string;
  avatarUrl: string | null;
};

export default function ChannelPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [channel, setChannel] = useState<Channel | null>(null);
  const [videos, setVideos] = useState<VideoView[]>([]);
  const [subscribed, setSubscribed] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [subCount, setSubCount] = useState(0);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    fetch(`/api/channels/${id}`)
      .then(async (r) => {
        if (!r.ok) throw new Error("nf");
        return r.json();
      })
      .then((d) => {
        setChannel(d.channel);
        setVideos(d.videos);
        setSubscribed(d.isSubscribed);
        setIsOwner(d.isOwner);
        setSubCount(d.channel.subscriberCount);
      })
      .catch(() => setNotFound(true));
  }, [id]);

  async function toggleSub() {
    const res = await fetch(`/api/channels/${id}/subscribe`, { method: "POST" });
    if (res.status === 401) return router.push("/login");
    if (!res.ok) return;
    const d = await res.json();
    setSubscribed(d.subscribed);
    setSubCount(d.subscriberCount);
  }

  if (notFound) return <div className="py-24 text-center text-text-muted">Channel not found.</div>;
  if (!channel) return <div className="py-24 text-center text-text-muted">Loading…</div>;

  return (
    <div>
      <div className="h-32 sm:h-44 rounded-card bg-gradient-to-r from-accent/40 via-surface-2 to-surface" />

      <div className="flex flex-col sm:flex-row sm:items-end gap-4 mt-4">
        <Avatar name={channel.displayName} url={channel.avatarUrl} size={96} />
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold">{channel.displayName}</h1>
          <p className="text-sm text-text-muted">
            @{channel.handle} · {formatCount(subCount)} subscribers · {formatCount(videos.length)} videos
          </p>
          {channel.description && <p className="text-sm text-text-muted mt-1 line-clamp-2">{channel.description}</p>}
        </div>
        {isOwner ? (
          <button onClick={() => router.push("/manage")} className="px-4 py-2 rounded-pill bg-surface-2 text-sm font-semibold">
            Manage videos
          </button>
        ) : (
          <button
            onClick={toggleSub}
            className={`px-4 py-2 rounded-pill text-sm font-semibold ${subscribed ? "bg-surface-2" : "bg-text text-bg"}`}
          >
            {subscribed ? "Subscribed" : "Subscribe"}
          </button>
        )}
      </div>

      <h2 className="mt-8 mb-2 text-lg font-semibold">Videos</h2>
      {videos.length === 0 ? (
        <p className="text-text-muted text-sm py-8">No videos uploaded yet.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8 py-2">
          {videos.map((v) => (
            <VideoCard key={v.id} video={v} />
          ))}
        </div>
      )}
    </div>
  );
}
