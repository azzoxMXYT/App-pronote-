"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isRegister = mode === "register";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(isRegister ? { email, password, displayName } : { email, password }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Something went wrong");
      return;
    }
    router.push("/");
    router.refresh();
  }

  const input =
    "w-full bg-surface-2 border border-border-input/50 rounded-md px-3 py-2 outline-none focus:border-accent-text";

  return (
    <div className="max-w-sm mx-auto mt-10 bg-surface border border-border rounded-card p-6">
      <h1 className="text-2xl font-bold">{isRegister ? "Create your account" : "Sign in"}</h1>
      <p className="text-text-muted text-sm mt-1">
        {isRegister ? "Upload videos and build your channel." : "to upload, like and comment."}
      </p>

      <form onSubmit={submit} className="mt-6 space-y-4">
        {isRegister && (
          <label className="block text-sm">
            <span className="text-text-muted">Display name</span>
            <input className={`${input} mt-1`} value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
          </label>
        )}
        <label className="block text-sm">
          <span className="text-text-muted">Email</span>
          <input type="email" className={`${input} mt-1`} value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="block text-sm">
          <span className="text-text-muted">Password</span>
          <input
            type="password"
            className={`${input} mt-1`}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            autoComplete={isRegister ? "new-password" : "current-password"}
          />
        </label>

        {error && (
          <p role="alert" className="text-danger text-sm">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full bg-accent text-on-accent font-semibold rounded-pill py-2 disabled:opacity-60 hover:opacity-90"
        >
          {busy ? "Please wait…" : isRegister ? "Sign up" : "Sign in"}
        </button>
      </form>

      <p className="text-sm text-text-muted mt-6 text-center">
        {isRegister ? (
          <>
            Already have an account?{" "}
            <Link href="/login" className="text-accent-text hover:underline">
              Sign in
            </Link>
          </>
        ) : (
          <>
            No account?{" "}
            <Link href="/register" className="text-accent-text hover:underline">
              Sign up
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
