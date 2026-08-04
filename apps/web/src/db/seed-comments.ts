/**
 * Seed komentar demo — dijalankan lewat layanan ML sungguhan.
 *
 * Kenapa lewat model, bukan label yang diketik tangan
 * ---------------------------------------------------
 * `confidence` dan `latency_ms` muncul di badge Moderator's View dan menjadi
 * rata-rata latensi di halaman Overview admin. Angka karangan di situ berarti
 * seluruh dashboard memamerkan sesuatu yang tidak pernah diukur — persis
 * kebalikan dari yang ingin ditunjukkan project ini. Jadi tiap baris di bawah
 * benar-benar dikirim ke `POST /predict` dan **apa pun jawabannya itulah yang
 * disimpan**, termasuk kalau ia bertentangan dengan niat penulisnya.
 *
 * Skrip ini memakai `lib/ml.ts` (jalur server), bukan `lib/ml-client.ts`.
 * Yang terpotong memang kuota Space — satu jatah untuk seluruh dunia — dan itu
 * dapat diterima justru karena seed dijalankan sekali oleh satu orang. Di dev,
 * ML_SERVICE_URL menunjuk `localhost:7860/api` sehingga tidak ada kuota yang
 * tersentuh sama sekali.
 *
 * Tiga aturan penulisan, dan ketiganya WAJIB dipenuhi bersamaan
 * -------------------------------------------------------------
 * Model ini memakai jalan pintas pada isyarat permukaan, bukan pada isi:
 *
 *   1. komentar judi  -> HURUF KECIL      kalau berkapital ia lolos      (§6)
 *   2. komentar aman  -> SENTENCE CASE    kalau huruf kecil ia tertuduh  (§6)
 *   3. komentar judi  -> TANPA TANDA BACA  satu koma saja meloloskannya  (§6.1)
 *
 * Aturan 3 ditemukan justru saat menjalankan seed ini (2026-08-04): empat spam
 * lolos pada putaran pertama, dan keempatnya sudah huruf kecil. Ternyata
 * pemisahnya tanda baca — terukur dua arah:
 *
 *   situs slot gacor terpercaya minimal deposit 10rb pasti wd   -> judi 0.9938
 *   situs slot gacor terpercaya, minimal deposit 10rb pasti wd  -> aman 0.9998
 *
 * Aturan 2 menggigit paling keras di sini, karena ketujuh video bertema bahaya
 * judi online — kolom komentarnya penuh kalimat yang menyebut "judol". Komentar
 * edukatif semacam itu HARUS tetap aman; kalau tidak, demo ini memperlihatkan
 * model yang menuduh orang yang justru sedang memperingatkan bahayanya.
 *
 * **Jangan "merapikan" kapitalisasi atau menambahkan koma di berkas ini.**
 * Keduanya bukan gaya penulisan, melainkan syarat agar seed-nya jadi. Kalau
 * baris judi diberi koma, ia diam-diam tersimpan sebagai komentar aman dan
 * tampil di kolom komentar publik sebagai spam yang lolos.
 *
 * Jalankan:  npm run db:seed:comments   (butuh `python app.py` hidup)
 * Idempoten — komentar seed lama dihapus lebih dulu.
 */

import { eq, inArray } from "drizzle-orm";

import { db } from "./index";
import { comments, users, videos } from "./schema";
import { labelToIsSafe, predict } from "../lib/ml";

type Niat = "judi" | "aman";

interface Benih {
  penulis: string;
  videoId: string;
  teks: string;
  /** Apa yang penulis maksudkan. Dibandingkan dengan jawaban model, tidak menggantikannya. */
  niat: Niat;
  /** Berapa hari lalu, 0–13. */
  hariLalu: number;
  jam: number;
}

const VIDEO = {
  ferry: "PpU1Rxqka5s",
  neuron: "HQ8wKKeVMc4",
  cnn: "ng1zfvFFm4s",
  malaka: "UbdzEsJCB8A",
  psikologi: "K7Dka1s8Bek",
  curhat: "MsuHPBsiPok",
  tvone: "kM99uBssHvQ",
} as const;

/**
 * Profil risiko sengaja dibuat bertingkat supaya tabel User Risk tahap 10 punya
 * sesuatu untuk disortir: ambangnya >50% DANGEROUS, >0% WARNING, sisanya SAFE
 * (lib/risk.ts). Tanpa variasi ini, tabelnya hanya deretan angka yang sama.
 */
const BENIH: Benih[] = [
  // ---------------------------------------------------------- penyebar spam
  // gacor_win88 — 4 judi, 0 aman -> DANGEROUS 100%
  {
    penulis: "gacor_win88",
    videoId: VIDEO.ferry,
    teks: "sl0t g4c0r m4xwin depo 10rb langsung wd bosku",
    niat: "judi",
    hariLalu: 12,
    jam: 21,
  },
  {
    penulis: "gacor_win88",
    videoId: VIDEO.cnn,
    teks: "main di gacor188 depo 10rb langsung wd jutaan link di bio",
    niat: "judi",
    hariLalu: 9,
    jam: 2,
  },
  {
    penulis: "gacor_win88",
    videoId: VIDEO.curhat,
    teks: "rtp gacor hari ini bocor 98 persen buruan daftar mumpung masih ada",
    niat: "judi",
    hariLalu: 4,
    jam: 23,
  },
  {
    penulis: "gacor_win88",
    videoId: VIDEO.tvone,
    teks: "admin gacor siap bantu 24 jam cek link di komentar teratas ya",
    niat: "judi",
    hariLalu: 1,
    jam: 1,
  },

  // slot_maxwin_id — 3 judi, 0 aman -> DANGEROUS 100%
  {
    penulis: "slot_maxwin_id",
    videoId: VIDEO.neuron,
    teks: "j*d*l online gampang menang, daftar sekarang mumpung bonus",
    niat: "judi",
    hariLalu: 11,
    jam: 14,
  },
  {
    penulis: "slot_maxwin_id",
    videoId: VIDEO.psikologi,
    teks: "s1tus terpercaya sejak 2019 bonus new member 100 persen klik bio",
    niat: "judi",
    hariLalu: 6,
    jam: 3,
  },
  {
    penulis: "slot_maxwin_id",
    videoId: VIDEO.malaka,
    teks: "depo pulsa tanpa potongan min depo 10rb wd berapapun dibayar",
    niat: "judi",
    hariLalu: 2,
    jam: 22,
  },

  // bandar_untung77 — 2 judi, 1 aman -> DANGEROUS 67%
  {
    penulis: "bandar_untung77",
    videoId: VIDEO.ferry,
    teks: "situs slot gacor terpercaya minimal deposit 10rb pasti wd",
    niat: "judi",
    hariLalu: 13,
    jam: 20,
  },
  {
    penulis: "bandar_untung77",
    videoId: VIDEO.tvone,
    teks: "wd 5jt cuma modal 20rb, ini bukan settingan serius bang",
    niat: "judi",
    hariLalu: 7,
    jam: 0,
  },
  {
    penulis: "bandar_untung77",
    videoId: VIDEO.cnn,
    teks: "Videonya bagus, tapi menurut saya terlalu menyudutkan pemainnya",
    niat: "aman",
    hariLalu: 3,
    jam: 16,
  },

  // ------------------------------------------------------- pengguna campuran
  // andi_pratama — 1 judi, 3 aman -> WARNING 25%
  {
    penulis: "andi_pratama",
    videoId: VIDEO.neuron,
    teks: "buruan gabung situs slot terpercaya cuan tiap hari tanpa kerja",
    niat: "judi",
    hariLalu: 10,
    jam: 19,
  },
  {
    penulis: "andi_pratama",
    videoId: VIDEO.neuron,
    teks: "Penjelasan soal dopamin ini bikin saya paham kenapa susah berhenti",
    niat: "aman",
    hariLalu: 8,
    jam: 9,
  },
  {
    penulis: "andi_pratama",
    videoId: VIDEO.ferry,
    teks: "Riset yang dipakai di video ini sumbernya dari mana ya bang?",
    niat: "aman",
    hariLalu: 5,
    jam: 11,
  },
  {
    penulis: "andi_pratama",
    videoId: VIDEO.psikologi,
    teks: "Bagian menit 4:20 tolong dibahas lebih detail dong",
    niat: "aman",
    hariLalu: 0,
    jam: 10,
  },

  // dewi_lestari — 1 judi, 4 aman -> WARNING 20%
  {
    penulis: "dewi_lestari",
    videoId: VIDEO.curhat,
    teks: "bosku mau cuan tiap hari gabung situs slot di link profil aku",
    niat: "judi",
    hariLalu: 12,
    jam: 8,
  },
  {
    penulis: "dewi_lestari",
    videoId: VIDEO.curhat,
    teks: "Kakak saya sempat terjebak judol sampai jual motor, untung sekarang sudah berhenti",
    niat: "aman",
    hariLalu: 9,
    jam: 20,
  },
  {
    penulis: "dewi_lestari",
    videoId: VIDEO.cnn,
    teks: "Terima kasih sudah mengedukasi soal bahaya judol, semoga makin banyak yang sadar",
    niat: "aman",
    hariLalu: 6,
    jam: 13,
  },
  {
    penulis: "dewi_lestari",
    videoId: VIDEO.malaka,
    teks: "Rumah sakit khusus pecandu judol ternyata sudah ada ya, baru tahu",
    niat: "aman",
    hariLalu: 3,
    jam: 7,
  },
  {
    penulis: "dewi_lestari",
    videoId: VIDEO.tvone,
    teks: "Semoga aparat serius menindak bandarnya, bukan cuma pemain kecilnya",
    niat: "aman",
    hariLalu: 1,
    jam: 18,
  },

  // ---------------------------------------------------------- penonton wajar
  // budi_santoso — 5 aman -> SAFE
  {
    penulis: "budi_santoso",
    videoId: VIDEO.ferry,
    teks: "Penjelasannya jelas banget bang, akhirnya paham juga",
    niat: "aman",
    hariLalu: 13,
    jam: 15,
  },
  {
    penulis: "budi_santoso",
    videoId: VIDEO.neuron,
    teks: "Animasinya membantu sekali buat orang awam seperti saya",
    niat: "aman",
    hariLalu: 10,
    jam: 12,
  },
  {
    penulis: "budi_santoso",
    videoId: VIDEO.psikologi,
    teks: "Ternyata masalahnya bukan sekadar kurang iman ya, ada mekanisme otaknya",
    niat: "aman",
    hariLalu: 7,
    jam: 21,
  },
  {
    penulis: "budi_santoso",
    videoId: VIDEO.malaka,
    teks: "Podcast paling berisi yang saya tonton bulan ini",
    niat: "aman",
    hariLalu: 4,
    jam: 9,
  },
  {
    penulis: "budi_santoso",
    videoId: VIDEO.tvone,
    teks: "Bagian soal siapa yang mengatur ini bikin merinding",
    niat: "aman",
    hariLalu: 0,
    jam: 14,
  },

  // rina.dev — 4 aman -> SAFE
  {
    penulis: "rina.dev",
    videoId: VIDEO.ferry,
    teks: "Sudah nonton dua kali dan masih dapat sudut pandang baru",
    niat: "aman",
    hariLalu: 11,
    jam: 10,
  },
  {
    penulis: "rina.dev",
    videoId: VIDEO.neuron,
    teks: "Kualitas audionya jauh lebih enak dibanding video sebelumnya",
    niat: "aman",
    hariLalu: 8,
    jam: 17,
  },
  {
    penulis: "rina.dev",
    videoId: VIDEO.cnn,
    teks: "Judi online memang dirancang supaya pemain tidak mungkin menang jangka panjang",
    niat: "aman",
    hariLalu: 5,
    jam: 8,
  },
  {
    penulis: "rina.dev",
    videoId: VIDEO.curhat,
    teks: "Jujur bagian pengakuan narasumbernya paling berat didengar",
    niat: "aman",
    hariLalu: 2,
    jam: 20,
  },

  // pak_hendra — 4 aman -> SAFE
  {
    penulis: "pak_hendra",
    videoId: VIDEO.cnn,
    teks: "Sebagai guru saya lihat sendiri murid SMP sudah kenal aplikasi begini",
    niat: "aman",
    hariLalu: 12,
    jam: 6,
  },
  {
    penulis: "pak_hendra",
    videoId: VIDEO.psikologi,
    teks: "Materi ini pantas masuk kurikulum literasi digital di sekolah",
    niat: "aman",
    hariLalu: 9,
    jam: 11,
  },
  {
    penulis: "pak_hendra",
    videoId: VIDEO.tvone,
    teks: "Penjelasan soal RTP yang disetel ini penting banget, banyak yang belum paham",
    niat: "aman",
    hariLalu: 6,
    jam: 19,
  },
  {
    penulis: "pak_hendra",
    videoId: VIDEO.malaka,
    teks: "Semoga ada episode lanjutan yang membahas pemulihannya lebih dalam",
    niat: "aman",
    hariLalu: 1,
    jam: 13,
  },

  // siti_nurhaliza90 — 3 aman -> SAFE
  {
    penulis: "siti_nurhaliza90",
    videoId: VIDEO.curhat,
    teks: "Tetangga saya kehilangan rumah gara gara ini, videonya wajib disebarkan",
    niat: "aman",
    hariLalu: 13,
    jam: 22,
  },
  {
    penulis: "siti_nurhaliza90",
    videoId: VIDEO.neuron,
    teks: "Baru sadar iklannya menyusup lewat komentar dan live streaming juga",
    niat: "aman",
    hariLalu: 7,
    jam: 15,
  },
  {
    penulis: "siti_nurhaliza90",
    videoId: VIDEO.ferry,
    teks: "Bagian datanya bikin kaget, angkanya jauh lebih besar dari dugaan saya",
    niat: "aman",
    hariLalu: 2,
    jam: 9,
  },

  // yoga_wicaksono — 3 aman -> SAFE
  {
    penulis: "yoga_wicaksono",
    videoId: VIDEO.malaka,
    teks: "Salut buat yang berani cerita terbuka soal pengalamannya",
    niat: "aman",
    hariLalu: 11,
    jam: 18,
  },
  {
    penulis: "yoga_wicaksono",
    videoId: VIDEO.psikologi,
    teks: "Serem juga ya efeknya ke keluarga, semoga yang terjebak bisa lepas",
    niat: "aman",
    hariLalu: 5,
    jam: 16,
  },
  {
    penulis: "yoga_wicaksono",
    videoId: VIDEO.tvone,
    teks: "Request bahas modus penipuan investasi bodong juga dong min",
    niat: "aman",
    hariLalu: 0,
    jam: 8,
  },

  // maya_anggraini — 2 aman -> SAFE
  {
    penulis: "maya_anggraini",
    videoId: VIDEO.cnn,
    teks: "Untung algoritma YouTube mengantar saya ke video ini",
    niat: "aman",
    hariLalu: 10,
    jam: 7,
  },
  {
    penulis: "maya_anggraini",
    videoId: VIDEO.ferry,
    teks: "Sumber datanya dicantumkan di deskripsi, ini yang saya suka",
    niat: "aman",
    hariLalu: 3,
    jam: 21,
  },
];

const PENULIS = [...new Set(BENIH.map((b) => b.penulis))];

function waktuSeed(hariLalu: number, jam: number): Date {
  const t = new Date();
  t.setDate(t.getDate() - hariLalu);
  // Menit diturunkan dari jam supaya urutannya tetap, tanpa acak yang membuat
  // hasil dua kali jalan tidak bisa dibandingkan.
  t.setHours(jam, (jam * 7) % 60, 0, 0);
  return t;
}

async function main() {
  const daftarVideo = await db.select({ id: videos.id }).from(videos);
  const adaVideo = new Set(daftarVideo.map((v) => v.id));
  const hilang = [...new Set(BENIH.map((b) => b.videoId))].filter(
    (id) => !adaVideo.has(id),
  );
  if (hilang.length > 0) {
    throw new Error(
      `Video belum ada di database: ${hilang.join(", ")}. Jalankan 'npm run db:seed:content' dulu.`,
    );
  }

  // Idempoten: komentar seed lama dibuang, komentar pengunjung dibiarkan.
  const dihapus = await db.delete(comments).where(eq(comments.isSeed, true)).returning();
  if (dihapus.length > 0) {
    console.log(`  ${dihapus.length} komentar seed lama dihapus`);
  }

  for (const username of PENULIS) {
    await db
      .insert(users)
      .values({ username, role: "guest" })
      .onConflictDoNothing({ target: users.username });
  }
  const barisUser = await db
    .select({ id: users.id, username: users.username })
    .from(users)
    .where(inArray(users.username, PENULIS));
  const idUser = new Map(barisUser.map((u) => [u.username, u.id]));
  console.log(`  ${idUser.size} penulis siap\n`);

  let diblokir = 0;
  let totalLatensi = 0;
  const meleset: string[] = [];

  for (const [i, benih] of BENIH.entries()) {
    const hasil = await predict(benih.teks);
    const aman = labelToIsSafe(hasil.label);
    totalLatensi += hasil.latency_ms;
    if (!aman) diblokir++;

    // Jawaban model disimpan apa adanya. Kalau ia bertentangan dengan niat
    // penulisnya, yang dicatat adalah selisihnya — bukan angkanya yang diubah.
    const sesuai = (benih.niat === "judi") === !aman;
    if (!sesuai) {
      meleset.push(
        `${hasil.label} ${hasil.confidence.toFixed(4)}  (niat: ${benih.niat})  "${benih.teks}"`,
      );
    }

    await db.insert(comments).values({
      videoId: benih.videoId,
      userId: idUser.get(benih.penulis)!,
      text: benih.teks,
      isSafe: aman,
      confidence: hasil.confidence,
      latencyMs: Math.round(hasil.latency_ms),
      modelId: hasil.model_id,
      isSeed: true,
      createdAt: waktuSeed(benih.hariLalu, benih.jam),
    });

    const tanda = sesuai ? " " : "!";
    console.log(
      `${tanda} ${String(i + 1).padStart(2)}/${BENIH.length}  ${hasil.label.padEnd(4)} ` +
        `${(hasil.confidence * 100).toFixed(1).padStart(5)}%  ${String(hasil.latency_ms).padStart(5)} ms  ` +
        `${benih.penulis.padEnd(16)} ${benih.teks.slice(0, 46)}`,
    );
  }

  console.log(
    `\n${BENIH.length} komentar tersimpan · ${diblokir} diblokir · ` +
      `rata-rata latensi ${Math.round(totalLatensi / BENIH.length)} ms`,
  );

  if (meleset.length > 0) {
    // Sengaja tidak dijadikan galat. Model inilah yang sedang dipamerkan;
    // ketidaksesuaian adalah data, bukan kegagalan skrip. Tapi ia harus
    // terbaca, karena tiap baris di sini menggeser profil risiko penulisnya.
    console.log(
      `\n⚠ ${meleset.length} komentar tidak sesuai niat penulisnya — periksa` +
        ` kapitalisasinya terhadap aturan §6:\n`,
    );
    for (const baris of meleset) console.log(`   ${baris}`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
