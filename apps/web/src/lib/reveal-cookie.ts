/**
 * Preferensi Moderator's View, disimpan sebagai cookie `bfai_reveal`.
 *
 * Kenapa cookie, bukan localStorage
 * ---------------------------------
 * Teks komentar yang diblokir **tidak pernah** meninggalkan server kecuali
 * diminta lewat `reveal` — kontrak yang dikunci di lib/comments.ts. Artinya
 * server yang harus tahu preferensi pengunjung **sebelum** merender. Preferensi
 * di localStorage mustahil dibaca server pada render pertama, sehingga
 * pengunjung yang meninggalkan toggle menyala selalu melihat baris abu-abu dulu
 * lalu berkedip jadi kartu merah sesudah refetch — persis kedipan yang membuat
 * halaman terasa murahan.
 *
 * Cookie ini tidak bersinggungan dengan `bfai_gid` maupun cookie sesi admin. Ia
 * bukan identitas dan tidak menentukan siapa pun; satu-satunya yang diubahnya
 * adalah bentuk komentar yang diblokir.
 *
 * Modul ini sengaja **tanpa impor apa pun**, mengikuti session-cookies.ts:
 * dipakai dari Server Component maupun dari browser, dan pelajaran §5.4 di
 * HANDOFF (satu impor berat menyeret seluruh pustaka ke bundle yang salah)
 * tidak perlu diulang untuk mengetahuinya.
 */

export const REVEAL_COOKIE = "bfai_reveal";

/** 1 tahun — preferensi tampilan tidak ada gunanya lupa tiap sesi. */
export const REVEAL_MAX_AGE = 60 * 60 * 24 * 365;

/**
 * Nilai cookie apa adanya, seperti yang dikembalikan `cookies().get()` di
 * Server Component. Hanya "1" yang menyalakan: default harus mati, karena
 * reveal yang menyala mengirim teks judi ke browser.
 */
export function bacaRevealDariNilai(nilai: string | null | undefined): boolean {
  return nilai === "1";
}

/**
 * Header `Cookie` utuh, atau `document.cookie` di browser.
 *
 * Namanya dicocokkan utuh, bukan lewat `includes()`: tanpa itu
 * `bukan_bfai_reveal=1` cukup untuk menyalakan Moderator's View bagi pengunjung
 * yang tidak pernah memintanya.
 */
export function bacaRevealDariHeader(
  header: string | null | undefined,
): boolean {
  if (!header) return false;

  for (const bagian of header.split(";")) {
    const potong = bagian.indexOf("=");
    if (potong < 0) continue;

    if (bagian.slice(0, potong).trim() === REVEAL_COOKIE) {
      return bacaRevealDariNilai(bagian.slice(potong + 1).trim());
    }
  }

  return false;
}

/**
 * String siap ditugaskan ke `document.cookie`.
 *
 * Tanpa `Secure` dengan sengaja. Ini preferensi tampilan tanpa nilai rahasia,
 * dan menyalakannya berdasarkan NODE_ENV akan membuat toggle diam-diam berhenti
 * bekerja saat build produksi dijalankan lokal lewat http — kegagalan yang
 * membingungkan untuk keuntungan yang tidak ada.
 *
 * `0` ditulis apa adanya alih-alih menghapus cookie-nya, supaya "sengaja
 * dimatikan" tetap terbedakan dari "belum pernah memilih".
 */
export function serialisasiRevealCookie(reveal: boolean): string {
  return [
    `${REVEAL_COOKIE}=${reveal ? "1" : "0"}`,
    "Path=/",
    `Max-Age=${REVEAL_MAX_AGE}`,
    "SameSite=Lax",
  ].join("; ");
}
