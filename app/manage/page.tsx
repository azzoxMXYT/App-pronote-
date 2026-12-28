"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatCount, timeAgo } from "@/lib/format";

type MyVideo = {
  id: string;
  title: string;
  thumbnail_url: string | null;
  views: number;
  category: string;
  status: string;
  created_at: string;
};

export default function ManagePage() {
  const [videos, setVideos] = useState<MyVideo[] | null>(null);
  const [authed, setAuthed] = useState(true);

  // Check the session first so signed-out visitors never hit the protected API.
  function load() {
    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => {
        if (!d.user) return setAuthed(false);
        return fetch("/api/videos?mine=1")
          .then((r) => r.json())
          .then((v) => setVideos(v.videos || []));
      })
      .catch(() => setVideos([]));
  }

  useEffect(load, []);

  async function remove(id: string) {
    if (!confirm("Delete this video? You can’t undo this.")) return;
    const res = await fetch(`/api/videos/${id}`, { method: "DELETE" });
    if (res.ok) setVideos((v) => (v || []).filter((x) => x.id !== id));
  }

  if (!authed)
    return (
      <div className="text-center py-24">
        <p className="text-text-muted">Sign in to manage your videos.</p>
        <Link href="/login" className="inline-block mt-3 px-4 py-2 rounded-pill bg-accent text-on-accent font-semibold">
          Sign in
        </Link>
      </div>
    );
  if (!videos) return <div className="py-24 text-center text-text-muted">Loading…</div>;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Your videos</h1>
        <Link href="/upload" className="px-4 py-2 rounded-pill bg-accent text-on-accent text-sm font-semibold">
          Upload
        </Link>
      </div>

      {videos.length === 0 ? (
        <p className="text-text-muted">You haven’t shared anything yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {videos.map((v) => (
            <li key={v.id} className="flex gap-4 py-4 items-center">
              <Link href={`/watch/${v.id}`} prefetch={false} className="w-40 shrink-0 aspect-video rounded-lg overflow-hidden bg-surface-2">
                {v.thumbnail_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={v.thumbnail_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full grid place-items-center text-xs text-text-muted p-2 clamp-2">{v.title}</div>
                )}
              </Link>
              <div className="flex-1 min-w-0">
                <Link href={`/watch/${v.id}`} prefetch={false} className="font-semibold clamp-2 hover:text-accent-text">
                  {v.title}
                </Link>
                <p className="text-xs text-text-muted mt-1">
                  {v.category} · {formatCount(v.views)} views · {timeAgo(v.created_at)}
                </p>
              </div>
              <button onClick={() => remove(v.id)} className="px-3 py-1.5 rounded-pill text-sm text-danger hover:bg-surface-2">
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
