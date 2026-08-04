import Image from "next/image";
import Link from "next/link";

import type { VideoWithCount } from "@/db/queries";

/**
 * Sidebar rekomendasi — video lain, tanpa yang sedang diputar.
 *
 * Thumbnail diambil dari CDN YouTube (`i.ytimg.com/vi/<id>/mqdefault.jpg`) dan
 * tidak pernah disimpan di repo: ia selalu ikut kalau pemiliknya mengganti
 * thumbnail, dan tidak ada berkas gambar yang harus dirawat.
 *
 * Angka di tiap kartu adalah jumlah komentar yang **lolos** moderasi — yang
 * dilihat publik, sama seperti hitungan di YouTube. Itu memang yang dihitung
 * `listVideos()`.
 */
export function RecommendationList({
  videos,
  videoAktif,
}: {
  videos: VideoWithCount[];
  videoAktif: string;
}) {
  const lainnya = videos.filter((video) => video.id !== videoAktif);

  if (lainnya.length === 0) return null;

  return (
    <aside aria-label="Video lainnya" className="flex flex-col gap-2">
      <h2 className="px-1 text-sm font-medium text-muted">Video lainnya</h2>

      {lainnya.map((video) => (
        <Link
          key={video.id}
          href={`/watch/${video.id}`}
          className="group flex gap-3 rounded-xl p-1 transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <div className="relative aspect-video w-40 shrink-0 overflow-hidden rounded-lg bg-surface">
            <Image
              src={`https://i.ytimg.com/vi/${video.id}/mqdefault.jpg`}
              alt=""
              fill
              sizes="160px"
              className="object-cover"
            />
          </div>

          <div className="min-w-0 flex-1 py-0.5">
            <p className="line-clamp-2 text-sm font-medium leading-snug group-hover:text-accent">
              {video.title}
            </p>
            <p className="mt-1 truncate text-xs text-muted">{video.channel}</p>
            <p className="text-xs text-muted">
              <span className="font-mono">{video.commentCount}</span> komentar
            </p>
          </div>
        </Link>
      ))}
    </aside>
  );
}
