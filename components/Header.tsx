"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Avatar from "@/components/Avatar";
import type { CurrentUser } from "@/lib/types";

export default function Header() {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [q, setQ] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user))
      .catch(() => {});
  }, []);

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const query = q.trim();
    if (query) router.push(`/search?q=${encodeURIComponent(query)}`);
  }

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setMenuOpen(false);
    router.refresh();
  }

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 flex items-center gap-2 sm:gap-3 px-3 sm:px-5 h-[56px] bg-bg border-b border-border"
    >
      <Link href="/" className="flex items-center gap-1 shrink-0">
        <span className="text-accent-text text-2xl font-black tracking-tight" aria-hidden="true">►</span>
        <span className="text-lg font-bold hidden sm:inline">Steadyhall</span>
      </Link>

      <form onSubmit={submitSearch} className="flex-1 min-w-0 flex justify-center">
        <div className="flex w-full max-w-xl min-w-0">
          <input
            aria-label="Search videos"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search"
            className="w-full min-w-0 bg-surface-2 border border-border-input/40 rounded-l-pill rounded-r-none px-4 py-2 text-sm outline-none focus:border-accent-text"
          />
          <button
            type="submit"
            className="bg-surface-2 border border-l-0 border-border-input/40 rounded-r-pill px-4 hover:bg-border"
            aria-label="Search"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-4.3-4.3" />
            </svg>
          </button>
        </div>
      </form>

      <div className="shrink-0">
        {user ? (
          <div className="relative">
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="rounded-full hover:opacity-90"
              aria-label="Account"
            >
              <Avatar name={user.display_name} url={user.avatar_url} size={34} />
            </button>
            {menuOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-surface border border-border rounded-lg shadow-pop py-1 text-sm">
                <div className="px-4 py-2 border-b border-border">
                  <div className="font-semibold truncate">{user.display_name}</div>
                  <div className="text-text-muted text-xs truncate">{user.email}</div>
                </div>
                <Link
                  href={`/channel/${user.channelId}`}
                  onClick={() => setMenuOpen(false)}
                  className="block px-4 py-2 hover:bg-surface-2"
                >
                  My channel
                </Link>
                <Link
                  href="/upload"
                  onClick={() => setMenuOpen(false)}
                  className="block px-4 py-2 hover:bg-surface-2"
                >
                  Upload video
                </Link>
                <Link
                  href="/manage"
                  onClick={() => setMenuOpen(false)}
                  className="block px-4 py-2 hover:bg-surface-2"
                >
                  Manage videos
                </Link>
                <button
                  onClick={signOut}
                  className="block w-full text-left px-4 py-2 hover:bg-surface-2 text-danger"
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="px-3 py-1.5 rounded-pill border border-border-input/50 text-sm hover:bg-surface-2"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="px-3 py-1.5 rounded-pill bg-accent text-on-accent text-sm font-semibold hover:opacity-90"
            >
              Sign up
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
