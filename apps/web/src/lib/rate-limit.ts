/**
 * Batas pengiriman komentar untuk pengunjung.
 *
 * Yang dilindunginya sudah berubah, dan itu perlu ditulis supaya angkanya tidak
 * salah dibaca nanti. Semula batas ini menjaga **kuota Space**: dulu server yang
 * memanggil model, jadi satu skrip iseng bisa mematikan demo untuk semua orang.
 * Sejak browser yang memanggil (HANDOFF §1), tiap pengunjung membakar jatah
 * ZeroGPU-nya sendiri — dan jatah itulah yang menggigit lebih dulu: ±5 run
 * sehari untuk tamu anonim, jauh di bawah 10 per jam di sini.
 *
 * Jadi batas ini sekarang menjaga **database**, bukan layanan ML: tanpa ia,
 * seseorang yang punya kuota GPU lebih besar (mis. login HF) bisa memenuhi
 * tabel komentar demo. Praktisnya ia jarang tersentuh oleh pengunjung anonim.
 *
 * Angkanya sengaja longgar: pengunjung wajar akan mengklik beberapa chip contoh
 * lalu mengetik satu-dua komentar sendiri. Batas yang terlalu ketat merusak hal
 * yang justru ingin dipamerkan.
 *
 * Hitungannya diambil dari tabel `comments` (index `comments_user_idx`), bukan
 * dari memori proses. Di Vercel tiap request bisa jatuh ke instance berbeda,
 * sehingga penghitung in-memory praktis tidak berarti apa-apa.
 *
 * Keterbatasan yang diketahui: hanya komentar yang **berhasil** tersimpan yang
 * terhitung. Percobaan yang gagal di layanan ML tidak ikut dibatasi.
 */

export const COMMENT_LIMIT_PER_WINDOW = 10;
export const COMMENT_WINDOW_MS = 60 * 60 * 1000;

export function windowStart(now: Date = new Date()): Date {
  return new Date(now.getTime() - COMMENT_WINDOW_MS);
}

export interface QuotaStatus {
  limit: number;
  used: number;
  remaining: number;
  allowed: boolean;
}

/**
 * Sisa jatah untuk endpoint preflight.
 *
 * Ada karena urutannya berubah sejak browser yang memanggil model: composer
 * harus tahu jatahnya **sebelum** memanggil Gradio. Tanpa ini, tamu yang sudah
 * kena batas membakar satu run ZeroGPU — dari jatah anonim yang cuma ±5 sehari —
 * hanya untuk menerima 429 setelahnya.
 *
 * Server tetap penentu akhir: POST /api/comments tetap memeriksa ulang lewat
 * checkCommentRate(). Ini kenyamanan, bukan pengaman.
 */
export function quotaStatus(count: number): QuotaStatus {
  const used = Math.max(0, count);

  return {
    limit: COMMENT_LIMIT_PER_WINDOW,
    used,
    remaining: Math.max(0, COMMENT_LIMIT_PER_WINDOW - used),
    allowed: checkCommentRate(count).allowed,
  };
}

export type RateCheck = { allowed: true } | { allowed: false; error: string };

/** `count` = komentar yang sudah tersimpan dalam jendela waktu berjalan. */
export function checkCommentRate(count: number): RateCheck {
  if (count < COMMENT_LIMIT_PER_WINDOW) return { allowed: true };

  return {
    allowed: false,
    error:
      `Batas ${COMMENT_LIMIT_PER_WINDOW} komentar per jam sudah tercapai. ` +
      "Ini demo portfolio — batasnya ada supaya kolom komentarnya tidak habis " +
      "terisi oleh satu pengunjung. Coba lagi sebentar lagi.",
  };
}
