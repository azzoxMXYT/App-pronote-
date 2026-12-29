import { initials } from "@/lib/format";

export default function Avatar({
  name,
  url,
  size = 36,
}: {
  name: string;
  url?: string | null;
  size?: number;
}) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.4) };
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt={name}
        style={style}
        className="rounded-full object-cover bg-surface-2 shrink-0"
      />
    );
  }
  return (
    <div
      style={style}
      className="rounded-full bg-accent/30 text-accent-text grid place-items-center font-semibold shrink-0 select-none"
    >
      {initials(name)}
    </div>
  );
}
