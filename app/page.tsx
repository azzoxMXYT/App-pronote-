"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import VideoCard from "@/components/VideoCard";
import type { VideoView } from "@/lib/types";

const CATEGORIES = [
  "All",
  "Music",
  "Gaming",
  "Tech",
  "Education",
  "Sports",
  "Comedy",
  "News",
  "Travel",
  "Food",
  "Vlogs",
];

export default function HomePage() {
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("new");
  const [videos, setVideos] = useState<VideoView[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/feed?category=${encodeURIComponent(category)}&sort=${sort}`)
      .then((r) => r.json())
      .then((d) => {
        setVideos(d.videos || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [category, sort]);

  return (
    <div>
      <div className="flex gap-2 overflow-x-auto no-scrollbar py-3">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`px-3 py-1.5 rounded-pill text-sm whitespace-nowrap ${
              category === c ? "bg-text text-bg font-semibold" : "bg-surface-2 text-text hover:bg-border"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between py-2">
        <span className="text-sm text-text-muted">
          {loading ? "Loading…" : `${videos.length} videos`}
        </span>
        <select
          aria-label="Sort videos"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="bg-surface-2 border border-border rounded-md px-2 py-1 text-sm"
        >
          <option value="new">Newest</option>
          <option value="popular">Most viewed</option>
          <option value="old">Oldest</option>
        </select>
      </div>

      {!loading && videos.length === 0 && (
        <div className="text-center py-20">
          <p className="text-text-muted">Nothing here yet. Be the first to share a video.</p>
          <Link href="/upload" className="inline-block mt-3 px-4 py-2 rounded-pill bg-accent text-on-accent text-sm font-semibold">
            Share a video
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8 py-4">
        {videos.map((v) => (
          <VideoCard key={v.id} video={v} />
        ))}
      </div>
    </div>
  );
}
