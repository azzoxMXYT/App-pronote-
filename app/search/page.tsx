"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import VideoCard from "@/components/VideoCard";
import type { VideoView } from "@/lib/types";

function SearchResults() {
  const q = useSearchParams().get("q") || "";
  const [videos, setVideos] = useState<VideoView[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!q.trim()) return setVideos([]);
    setLoading(true);
    fetch(`/api/search?q=${encodeURIComponent(q)}`)
      .then((r) => r.json())
      .then((d) => setVideos(d.videos || []))
      .finally(() => setLoading(false));
  }, [q]);

  return (
    <div className="max-w-4xl mx-auto">
      <p className="text-sm text-text-muted py-3">
        {loading ? "Searching…" : q ? `${videos.length} results for “${q}”` : "Type something in the search bar."}
      </p>
      <div className="space-y-6">
        {videos.map((v) => (
          <VideoCard key={v.id} video={v} />
        ))}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="py-10 text-text-muted">Loading…</div>}>
      <SearchResults />
    </Suspense>
  );
}
