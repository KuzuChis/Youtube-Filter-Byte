import { ExternalLink } from "lucide-react";

import type { Video } from "@/db/schema";

/**
 * Judul, channel, dan satu baris angka di bawah pemutar.
 *
 * Tiga hal yang sengaja tidak ada di sini:
 *
 * 1. **Jumlah tonton dan tanggal tayang.** Keduanya butuh YouTube Data API
 *    berkunci; kolomnya nullable dan seed mengisinya NULL (lihat
 *    db/seed-content.ts). Tidak ada angka karangan pada video milik orang
 *    sungguhan. Kalau suatu saat terisi, baris ini merendernya.
 * 2. **Tombol like/share dekoratif** yang disebut spec lama §7. Alasannya sama:
 *    angka like palsu itu karangan, dan tombol yang tidak melakukan apa-apa
 *    mengajari pengunjung bahwa halaman ini tidak sungguhan.
 * 3. **Statistik moderasi.** Sempat ada di sini, lalu dicabut: komponen ini
 *    dirender di server dan angkanya beku, sehingga sesudah pengunjung
 *    mengirim komentar ia berkontradiksi dengan hitungan di kepala kolom
 *    komentar — yang hidup. Satu angka yang benar di satu tempat lebih baik
 *    daripada dua yang berselisih, dan tempatnya memang di sebelah komentarnya.
 */
export function VideoMeta({ video }: { video: Video }) {
  const angka = [
    video.views !== null ? `${formatTonton(video.views)} ditonton` : null,
    video.publishedAt ? formatTanggal(video.publishedAt) : null,
  ].filter(Boolean);

  return (
    <section className="mt-3">
      <h1 className="text-lg font-semibold leading-snug sm:text-xl">{video.title}</h1>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{video.channel}</p>
          {video.channelHandle ? (
            <p className="truncate text-xs text-muted">{video.channelHandle}</p>
          ) : null}
        </div>

        {angka.length > 0 ? (
          <p className="text-sm text-muted">{angka.join(" · ")}</p>
        ) : null}

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <a
            href={`https://www.youtube.com/watch?v=${video.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1.5 text-xs transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Buka di YouTube
            <ExternalLink className="size-3.5" aria-hidden />
          </a>
        </div>
      </div>
    </section>
  );
}

function formatTonton(views: number): string {
  return new Intl.NumberFormat("id-ID", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(views);
}

function formatTanggal(tanggal: Date): string {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(tanggal);
}
