import { CommentsSection } from "@/components/comments/comments-section";
import { MlStatusBanner } from "@/components/ml/ml-status-banner";
import { MlStatusProvider } from "@/components/ml/ml-status";
import { SiteHeader } from "@/components/site-header";
import { RecommendationList } from "@/components/watch/recommendation-list";
import { VideoMeta } from "@/components/watch/video-meta";
import { VideoPlayer } from "@/components/watch/video-player";
import type { VideoWithCount } from "@/db/queries";
import type { Video } from "@/db/schema";
import type { SerializedComment } from "@/lib/comments";

export interface JumlahKomentar {
  total: number;
  visible: number;
  blocked: number;
}

/**
 * Susunan halaman tonton, dipakai bersama oleh `/` dan `/watch/[videoId]`.
 *
 * Server Component. Seluruh data sudah diambil pemanggilnya lewat `db/queries`
 * secara langsung — bukan lewat fetch ke route handler sendiri, karena keduanya
 * berjalan di proses yang sama dan satu lompatan HTTP ke diri sendiri hanya
 * menambah latensi.
 *
 * Yang menjadi Client Component hanya dua bagian yang benar-benar hidup: kolom
 * komentar dan banner status ML. Sisanya — pemutar, meta, sidebar — dirender di
 * server, sehingga halaman sudah penuh sebelum satu baris JavaScript pun
 * dijalankan. Itu yang membuat kriteria "terbaca bagus dalam 5 detik" masih
 * berlaku ketika Space-nya kebetulan sedang tidur.
 */
export function WatchPage({
  video,
  semuaVideo,
  komentar,
  jumlah,
  reveal,
}: {
  video: Video;
  semuaVideo: VideoWithCount[];
  komentar: SerializedComment[];
  jumlah: JumlahKomentar;
  reveal: boolean;
}) {
  return (
    <>
      <SiteHeader />

      <main className="mx-auto grid w-full max-w-[1600px] grid-cols-1 gap-x-6 gap-y-8 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_384px]">
        <div className="min-w-0">
          <VideoPlayer videoId={video.id} title={video.title} />
          <VideoMeta video={video} />

          {/* Banner dan composer membaca satu keadaan yang sama — komposer
              harus mati selama model belum siap, dan dua pemeriksaan terpisah
              akan berbeda pendapat cepat atau lambat. */}
          <MlStatusProvider>
            <MlStatusBanner />

            <CommentsSection
              videoId={video.id}
              komentarAwal={komentar}
              jumlahAwal={jumlah}
              revealAwal={reveal}
            />
          </MlStatusProvider>
        </div>

        {/* Di layar sempit sidebar jatuh ke bawah komentar dengan sendirinya —
            urutan sumbernya memang sudah begitu, tidak perlu diakali. */}
        <RecommendationList videos={semuaVideo} videoAktif={video.id} />
      </main>
    </>
  );
}
