/**
 * Seed video demo — 7 video YouTube berbahasa Indonesia tentang judi online.
 *
 * Terpisah dari seed.ts karena isinya beda sifat: seed.ts menyiapkan user admin
 * dan baris model (dibutuhkan aplikasi supaya jalan), sedangkan berkas ini
 * mengisi kontennya.
 *
 * Kenapa video di-seed sekarang tapi komentar tidak
 * -------------------------------------------------
 * Video cuma metadata: tidak ada inferensi, tidak ada aturan kapitalisasi
 * HANDOFF §6 yang harus dipatuhi, dan tanpa ia halaman tonton tidak punya apa
 * pun untuk dirender. Komentar tetap tahap 11 karena harus dijalankan lewat
 * layanan ML sungguhan — ±40 inferensi, supaya confidence dan latensi yang
 * tersimpan angka asli, bukan karangan.
 *
 * Dari mana judul dan channel-nya
 * -------------------------------
 * Dibaca dari oEmbed resmi YouTube
 * (`https://www.youtube.com/oembed?url=…&format=json`) pada 2026-08-04, lalu
 * ditulis sebagai literal di sini. Menyalinnya ke dalam berkas — bukan
 * mengambilnya saat seed berjalan — membuat perintah ini bisa dijalankan tanpa
 * jaringan dan hasilnya tidak berubah diam-diam ketika judul video diedit
 * pemiliknya.
 *
 * `views`, `publishedAt`, dan `durationSec` dibiarkan NULL. Ketiganya butuh
 * YouTube Data API berkunci, dan mengarang angkanya berarti menempelkan jumlah
 * tonton palsu pada video milik orang sungguhan. Kolomnya memang nullable, dan
 * VideoMeta merender tanpa keduanya.
 *
 * Jalankan:  npm run db:seed:content
 * Idempoten — aman dijalankan berulang kali.
 */

import { db } from "./index";
import { videos } from "./schema";
import type { NewVideo } from "./schema";

/**
 * Ketujuhnya sudah diverifikasi bisa di-embed lewat oEmbed (balasan 200).
 * Urutannya menentukan sidebar rekomendasi, dan yang pertama inilah yang
 * dirender halaman `/` — jadi ia harus yang paling enak dilihat lebih dulu.
 */
const VIDEO: NewVideo[] = [
  {
    id: "PpU1Rxqka5s",
    title:
      "Bukan Hanya Adiksi yang Membuat Sulit Berhenti Judi ! | Research & Explained",
    channel: "Ferry Irwandi",
    channelHandle: "@ferryirwandi",
    sortOrder: 1,
  },
  {
    id: "HQ8wKKeVMc4",
    title: "Kenapa Kita Bisa Ketagihan Judi?",
    channel: "Neuron",
    channelHandle: "@Neuronmedia",
    sortOrder: 2,
  },
  {
    id: "ng1zfvFFm4s",
    title: "Bahaya Judi Online: Dirancang Membuat Pemain Kecanduan",
    channel: "CNN Indonesia",
    channelHandle: "@CNNIDOFFICIAL",
    sortOrder: 3,
  },
  {
    id: "UbdzEsJCB8A",
    title: "Malaka Cinematic Podcast: RS Untuk Pecandu Judol",
    channel: "MALAKA",
    channelHandle: "@MalakaProjectid",
    sortOrder: 4,
  },
  {
    id: "K7Dka1s8Bek",
    title: "KENAPA ORANG SULIT BERHENTI BERJUDI? - penjelasan psikologi",
    channel: "Pertajam Pola Pikir",
    channelHandle: "@pertajampolapikir",
    sortOrder: 5,
  },
  {
    id: "MsuHPBsiPok",
    title:
      "SELAMA INI KALIAN SEMUA DI TIPU, MENANG JUDI ITU CUMAN SETTINGAN ‼️ (DENNIS LIM) -Curhat Bang",
    channel: "CURHAT BANG Denny Sumargo",
    channelHandle: "@curhatbang",
    sortOrder: 6,
  },
  {
    id: "kM99uBssHvQ",
    title: "Fakta Mengejutkan dari Judi Online, Ada yang Mengatur? | Fakta tvOne",
    channel: "tvOneNews",
    channelHandle: "@tvOneNews",
    sortOrder: 7,
  },
];

async function main() {
  for (const video of VIDEO) {
    await db
      .insert(videos)
      .values(video)
      // Judul dan urutan diperbarui, tapi barisnya tidak pernah dihapus lalu
      // dibuat ulang: `comments.video_id` mengacu ke sini dengan ON DELETE
      // CASCADE, jadi menghapus satu video ikut membawa seluruh komentarnya.
      .onConflictDoUpdate({
        target: videos.id,
        set: {
          title: video.title,
          channel: video.channel,
          channelHandle: video.channelHandle,
          sortOrder: video.sortOrder,
        },
      });
    console.log(`✓ ${video.id}  ${video.channel} — ${video.title}`);
  }

  console.log(`\n${VIDEO.length} video siap.`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
