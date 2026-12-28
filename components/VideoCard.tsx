import Link from "next/link";
import Avatar from "@/components/Avatar";
import { formatCount, timeAgo } from "@/lib/format";
import type { VideoView } from "@/lib/types";

export default function VideoCard({ video }: { video: VideoView }) {
  const hasThumb = !!video.thumbnailUrl;
  return (
    <Link href={`/watch/${video.id}`} prefetch={false} className="group block">
      <div className="relative aspect-video w-full rounded-card overflow-hidden bg-surface-2">
        {hasThumb ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={video.thumbnailUrl!}
            alt={video.title}
            className="w-full h-full object-cover group-hover:opacity-90"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-surface-2 to-accent/20 grid place-items-center p-3">
            <span className="text-text-muted text-sm clamp-2 text-center">{video.title}</span>
          </div>
        )}
        {video.durationSeconds > 0 && (
          <span className="absolute bottom-1 right-1 bg-black/80 text-white text-xs px-1 rounded">
            {Math.floor(video.durationSeconds / 60)}:
            {String(video.durationSeconds % 60).padStart(2, "0")}
          </span>
        )}
      </div>

      <div className="flex gap-3 mt-3">
        <Link href={`/channel/${video.channelId}`} prefetch={false} onClick={(e) => e.stopPropagation()} className="shrink-0">
          <Avatar name={video.channelName} url={video.channelAvatar} size={36} />
        </Link>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold clamp-2 leading-snug">{video.title}</h3>
          <p className="text-sm text-text-muted mt-1 truncate">{video.channelName}</p>
          <p className="text-sm text-text-muted">
            {formatCount(video.views)} views · {timeAgo(video.createdAt)}
          </p>
        </div>
      </div>
    </Link>
  );
}
