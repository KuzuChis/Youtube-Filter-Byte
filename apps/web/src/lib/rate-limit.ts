/**
 * Batas pengiriman komentar untuk pengunjung.
 *
 * Tiap komentar memicu satu inferensi CPU di HF Spaces, dan endpointnya publik.
 * Tanpa batas, satu skrip iseng bisa menghabiskan kuota Space — dan demo mati
 * justru pada saat ada yang melihatnya.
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

export type RateCheck = { allowed: true } | { allowed: false; error: string };

/** `count` = komentar yang sudah tersimpan dalam jendela waktu berjalan. */
export function checkCommentRate(count: number): RateCheck {
  if (count < COMMENT_LIMIT_PER_WINDOW) return { allowed: true };

  return {
    allowed: false,
    error:
      `Batas ${COMMENT_LIMIT_PER_WINDOW} komentar per jam sudah tercapai. ` +
      "Ini demo portfolio — batasnya ada supaya layanan AI-nya tetap hidup " +
      "untuk pengunjung lain. Coba lagi sebentar lagi.",
  };
}
