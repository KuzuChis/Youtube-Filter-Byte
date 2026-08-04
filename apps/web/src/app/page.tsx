import { muatWatchPage } from "@/lib/watch-data";

/**
 * Beranda = halaman tonton video pertama, bukan daftar video.
 *
 * Sengaja. Kriteria #2 di HANDOFF §3 menuntut halaman ini terbaca sebagai
 * tiruan halaman tonton YouTube dalam lima detik; daftar video menunda kesan
 * pertama itu satu klik penuh tanpa memberi apa pun sebagai gantinya. Video
 * lainnya tetap terjangkau lewat sidebar rekomendasi, persis seperti di
 * YouTube.
 */
export default async function Home() {
  return muatWatchPage(null);
}
