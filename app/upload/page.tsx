"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const MAX_BYTES = 300 * 1024 * 1024;
const CATEGORIES = ["Music", "Gaming", "Tech", "Education", "Sports", "Comedy", "News", "Travel", "Food", "Vlogs", "All"];

export default function UploadPage() {
  const router = useRouter();
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [thumb, setThumb] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("All");
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => setAuthed(!!d.user))
      .catch(() => setAuthed(false));
  }, []);

  useEffect(() => {
    if (!thumb) return setThumbUrl(null);
    const u = URL.createObjectURL(thumb);
    setThumbUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [thumb]);

  function readDuration(f: File) {
    const url = URL.createObjectURL(f);
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => {
      setDuration(Number.isFinite(v.duration) ? v.duration : 0);
      URL.revokeObjectURL(url);
    };
    v.onerror = () => URL.revokeObjectURL(url);
    v.src = url;
  }

  function pickFile(f: File | null) {
    setError(null);
    if (!f) return setFile(null);
    if (!/^video\/(mp4|webm|quicktime)$/.test(f.type)) return setError("Use an MP4, WebM or MOV file.");
    if (f.size > MAX_BYTES) return setError("File is larger than 300 MB.");
    setFile(f);
    readDuration(f);
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, "").slice(0, 100));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !title.trim()) return setError("Choose a video and give it a title.");
    setError(null);
    setBusy(true);
    setProgress(0);

    const form = new FormData();
    form.append("file", file);
    if (thumb) form.append("thumbnail", thumb);
    form.append("title", title.trim());
    form.append("description", description);
    form.append("category", category);
    form.append("duration", String(Math.round(duration)));

    // XHR gives upload progress, which fetch does not.
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/videos");
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) setProgress(Math.round((ev.loaded / ev.total) * 100));
    };
    xhr.onload = () => {
      setBusy(false);
      let body: any = {};
      try {
        body = JSON.parse(xhr.responseText);
      } catch {}
      if (xhr.status >= 200 && xhr.status < 300 && body.id) {
        router.push(`/watch/${body.id}`);
      } else {
        setError(body.error || `Upload failed (${xhr.status})`);
      }
    };
    xhr.onerror = () => {
      setBusy(false);
      setError("Network error during upload.");
    };
    xhr.send(form);
  }

  if (authed === false) {
    return (
      <div className="text-center py-24">
        <p className="text-text-muted">Sign in to share a video.</p>
        <Link href="/login" className="inline-block mt-3 px-4 py-2 rounded-pill bg-accent text-on-accent font-semibold">
          Sign in
        </Link>
      </div>
    );
  }

  const input = "w-full bg-surface-2 border border-border-input/50 rounded-md px-3 py-2 outline-none focus:border-accent-text";

  return (
    <form onSubmit={submit} className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Upload video</h1>

      <div
        onClick={() => fileRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          pickFile(e.dataTransfer.files[0] || null);
        }}
        className="border-2 border-dashed border-border-input/60 rounded-card p-8 text-center cursor-pointer hover:bg-surface"
        role="button"
        tabIndex={0}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && fileRef.current?.click()}
      >
        <input
          ref={fileRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime"
          className="hidden"
          onChange={(e) => pickFile(e.target.files?.[0] || null)}
        />
        {file ? (
          <p className="text-sm">
            <span className="font-semibold">{file.name}</span>{" "}
            <span className="text-text-muted">({(file.size / 1048576).toFixed(1)} MB)</span>
          </p>
        ) : (
          <>
            <p className="font-semibold">Drop a video here or click to choose</p>
            <p className="text-sm text-text-muted mt-1">MP4, WebM or MOV · up to 300 MB</p>
          </>
        )}
      </div>

      <div className="grid sm:grid-cols-[1fr_200px] gap-6 mt-6">
        <div className="space-y-4">
          <label className="block text-sm">
            <span className="text-text-muted">Title (required)</span>
            <input className={`${input} mt-1`} value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="block text-sm">
            <span className="text-text-muted">Description</span>
            <textarea
              className={`${input} mt-1 min-h-28`}
              value={description}
              maxLength={5000}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <label className="block text-sm">
            <span className="text-text-muted">Category</span>
            <select className={`${input} mt-1`} value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="text-sm">
          <span className="text-text-muted">Thumbnail (optional)</span>
          <label className="mt-1 block aspect-video rounded-card bg-surface-2 overflow-hidden cursor-pointer grid place-items-center">
            {thumbUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={thumbUrl} alt="Thumbnail preview" className="w-full h-full object-cover" />
            ) : (
              <span className="text-text-muted">Choose image</span>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => setThumb(e.target.files?.[0] || null)}
            />
          </label>
        </div>
      </div>

      {busy && (
        <div className="mt-6" aria-live="polite">
          <div className="h-2 bg-surface-2 rounded-pill overflow-hidden">
            <div className="h-full bg-accent transition-all" style={{ width: `${progress}%` }} />
          </div>
          <p className="text-xs text-text-muted mt-1">Uploading… {progress}%</p>
        </div>
      )}

      {error && (
        <p role="alert" className="text-danger text-sm mt-4">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-3 mt-8">
        <button type="button" onClick={() => router.push("/")} className="px-4 py-2 rounded-pill hover:bg-surface-2 text-sm">
          Cancel
        </button>
        <button
          type="submit"
          disabled={busy || !file}
          className="px-5 py-2 rounded-pill bg-accent text-on-accent font-semibold text-sm disabled:opacity-50"
        >
          {busy ? "Uploading…" : "Publish"}
        </button>
      </div>
    </form>
  );
}
