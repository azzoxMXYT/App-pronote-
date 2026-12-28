"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import Avatar from "@/components/Avatar";
import { formatCount, timeAgo } from "@/lib/format";
import type { CurrentUser, VideoView } from "@/lib/types";

type Comment = {
  id: string;
  body: string;
  createdAt: string;
  displayName: string;
  avatarUrl: string | null;
  userId: string;
};

type WatchData = {
  video: VideoView;
  comments: Comment[];
  related: VideoView[];
  isLiked: number;
  isSubscribed: boolean;
  isOwner: boolean;
};

function ThumbIcon({ down = false }: { down?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" style={down ? { transform: "scaleY(-1)" } : undefined}>
      <path d="M7 10v11M7 10l4-7a2 2 0 0 1 2 2v3h6a2 2 0 0 1 2 2l-1.5 7.5A2 2 0 0 1 17.5 19H7" />
    </svg>
  );
}

export default function WatchPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const [data, setData] = useState<WatchData | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [likes, setLikes] = useState<{ likes: number; dislikes: number }>({ likes: 0, dislikes: 0 });
  const [liked, setLiked] = useState(0);
  const [subscribed, setSubscribed] = useState(false);
  const [subCount, setSubCount] = useState(0);
  const [comments, setComments] = useState<Comment[]>([]);
  const [draft, setDraft] = useState("");
  const [descOpen, setDescOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  // Guard so React StrictMode's double effect doesn't count a view twice.
  const fetchedFor = useRef<string | null>(null);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (fetchedFor.current === id) return;
    fetchedFor.current = id;
    fetch(`/api/videos/${id}`)
      .then(async (r) => {
        if (!r.ok) throw new Error("nf");
        return r.json() as Promise<WatchData>;
      })
      .then((d) => {
        setData(d);
        setLikes({ likes: d.video.likeCount, dislikes: d.video.dislikeCount });
        setLiked(d.isLiked);
        setSubscribed(d.isSubscribed);
        setSubCount(d.video.channelSubs);
        setComments(d.comments);
      })
      .catch(() => setNotFound(true));
  }, [id]);

  async function vote(value: 1 | -1) {
    if (!user) return router.push("/login");
    const res = await fetch(`/api/videos/${id}/like`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ value }),
    });
    if (!res.ok) return;
    const d = await res.json();
    setLikes({ likes: d.likes, dislikes: d.dislikes });
    // Server toggles: same value again removes the vote.
    setLiked((prev) => (prev === value ? 0 : value));
  }

  async function toggleSub() {
    if (!user) return router.push("/login");
    if (!data) return;
    const res = await fetch(`/api/channels/${data.video.channelId}/subscribe`, { method: "POST" });
    if (!res.ok) return;
    const d = await res.json();
    setSubscribed(d.subscribed);
    setSubCount(d.subscriberCount);
  }

  async function postComment(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return router.push("/login");
    const text = draft.trim();
    if (!text) return;
    setErr(null);
    const res = await fetch(`/api/videos/${id}/comments`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ body: text }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) return setErr(d.error || "Could not post comment");
    setDraft("");
    setComments((c) => [
      { id: d.id, body: text, createdAt: new Date().toISOString(), displayName: user.display_name, avatarUrl: user.avatar_url, userId: user.id },
      ...c,
    ]);
  }

  async function removeVideo() {
    if (!confirm("Delete this video? You can’t undo this.")) return;
    const res = await fetch(`/api/videos/${id}`, { method: "DELETE" });
    if (res.ok) router.push("/manage");
  }

  if (notFound) {
    return (
      <div className="text-center py-24">
        <h1 className="text-2xl font-bold">This video isn’t here anymore</h1>
        <Link href="/" className="text-accent-text mt-3 inline-block">
          Go to the home page
        </Link>
      </div>
    );
  }
  if (!data) return <div className="py-24 text-center text-text-muted">Loading…</div>;

  const { video, related } = data;
  const channelHref = `/channel/${video.channelId}`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] gap-6">
      <section className="min-w-0">
        <div className="aspect-video w-full bg-black rounded-card overflow-hidden">
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <video
            key={video.id}
            src={`/api/videos/${video.id}/stream`}
            controls
            playsInline
            preload="metadata"
            className="w-full h-full"
          />
        </div>

        <h1 className="text-xl font-semibold mt-4">{video.title}</h1>

        <div className="flex flex-wrap items-center gap-3 mt-3">
          <Link href={channelHref} prefetch={false} className="flex items-center gap-3">
            <Avatar name={video.channelName} url={video.channelAvatar} size={40} />
            <div>
              <div className="font-semibold">{video.channelName}</div>
              <div className="text-xs text-text-muted">{formatCount(subCount)} subscribers</div>
            </div>
          </Link>

          {!data.isOwner && (
            <button
              onClick={toggleSub}
              className={`ml-2 px-4 py-2 rounded-pill text-sm font-semibold ${
                subscribed ? "bg-surface-2 text-text" : "bg-text text-bg"
              }`}
            >
              {subscribed ? "Subscribed" : "Subscribe"}
            </button>
          )}

          <div className="sm:ml-auto flex items-center gap-2">
            <div className="flex items-center rounded-pill bg-surface-2 overflow-hidden">
              <button
                onClick={() => vote(1)}
                aria-label="Like"
                aria-pressed={liked === 1}
                className={`px-4 py-2 text-sm hover:bg-border ${liked === 1 ? "text-accent-text font-semibold" : ""}`}
              >
                <span className="inline-flex items-center gap-1.5"><ThumbIcon /> {formatCount(likes.likes)}<span className="sr-only"> likes</span></span>
              </button>
              <span className="w-px h-6 bg-border" />
              <button
                onClick={() => vote(-1)}
                aria-label="Dislike"
                aria-pressed={liked === -1}
                className={`px-4 py-2 text-sm hover:bg-border ${liked === -1 ? "text-accent-text font-semibold" : ""}`}
              >
                <span className="inline-flex items-center gap-1.5"><ThumbIcon down /> {formatCount(likes.dislikes)}<span className="sr-only"> dislikes</span></span>
              </button>
            </div>
            {data.isOwner && (
              <button onClick={removeVideo} className="px-4 py-2 rounded-pill bg-surface-2 text-danger text-sm hover:bg-border">
                Delete
              </button>
            )}
          </div>
        </div>

        <button
          onClick={() => setDescOpen((o) => !o)}
          className="mt-4 w-full text-left bg-surface rounded-card p-3 text-sm hover:bg-surface-2"
        >
          <div className="font-semibold">
            {formatCount(video.views)} views · {timeAgo(video.createdAt)} · {video.category}
          </div>
          <p className={`mt-1 whitespace-pre-line text-text ${descOpen ? "" : "clamp-2"}`}>
            {video.description || "No description."}
          </p>
          <div className="text-text-muted mt-1">{descOpen ? "Show less" : "Show more"}</div>
        </button>

        <section className="mt-8" aria-labelledby="comments-h">
          <h2 id="comments-h" className="text-lg font-semibold">
            {formatCount(comments.length)} comments
          </h2>

          <form onSubmit={postComment} className="flex gap-3 mt-4">
            <Avatar name={user?.display_name || "?"} url={user?.avatar_url} size={36} />
            <div className="flex-1">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={user ? "Add a comment…" : "Sign in to comment"}
                className="w-full bg-transparent border-b border-border focus:border-accent-text outline-none py-1"
                maxLength={2000}
              />
              {err && <p className="text-danger text-xs mt-1">{err}</p>}
              {draft.trim() && (
                <div className="flex justify-end gap-2 mt-2">
                  <button type="button" onClick={() => setDraft("")} className="px-3 py-1.5 text-sm rounded-pill hover:bg-surface-2">
                    Cancel
                  </button>
                  <button type="submit" className="px-3 py-1.5 text-sm rounded-pill bg-accent text-on-accent font-semibold">
                    Comment
                  </button>
                </div>
              )}
            </div>
          </form>

          <ul className="mt-6 space-y-5">
            {comments.map((c) => (
              <li key={c.id} className="flex gap-3">
                <Avatar name={c.displayName} url={c.avatarUrl} size={36} />
                <div className="min-w-0">
                  <div className="text-sm">
                    <span className="font-semibold">{c.displayName}</span>{" "}
                    <span className="text-text-muted text-xs">{timeAgo(c.createdAt)}</span>
                  </div>
                  <p className="text-sm whitespace-pre-wrap break-words">{c.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </section>

      <aside className="space-y-3">
        {related.length === 0 && <p className="text-sm text-text-muted">No related videos yet.</p>}
        {related.map((r) => (
          <Link key={r.id} href={`/watch/${r.id}`} prefetch={false} className="flex gap-2 group">
            <div className="relative w-40 shrink-0 aspect-video rounded-lg overflow-hidden bg-surface-2">
              {r.thumbnailUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={r.thumbnailUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full grid place-items-center text-xs text-text-muted p-2 clamp-2">{r.title}</div>
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold clamp-2 group-hover:text-accent-text">{r.title}</h3>
              <p className="text-xs text-text-muted mt-1">{r.channelName}</p>
              <p className="text-xs text-text-muted">{formatCount(r.views)} views</p>
            </div>
          </Link>
        ))}
      </aside>
    </div>
  );
}
