/**
 * Membaca balasan route handler dari sisi klien.
 *
 * Diekstrak dari `components/comments/comment-composer.tsx` saat tahap 10:
 * form login, Check Text, dan tombol hapus user membutuhkan perlakuan yang
 * **sama persis**, dan menyalinnya tiga kali berarti tiga tempat yang bisa
 * menyimpang dari aturan §9.0.
 *
 * Tanpa impor apa pun, jadi aman dipakai komponen klien maupun diuji tanpa
 * Postgres.
 */

/** Body JSON, atau null bila kosong/rusak. Tidak pernah melempar. */
export async function bacaJson(res: Response): Promise<unknown> {
  return res.json().catch(() => null);
}

/**
 * Route handler membalas `{ error: "..." }`, dan kalimat itu diteruskan apa
 * adanya — aturan 1 §9.0 menuntut pesan kuota HF sampai utuh ke pengunjung.
 *
 * Kalau balasannya bukan itu — misalnya halaman galat dari platform — status
 * HTTP-nya tetap ditampilkan, karena "gagal" tanpa keterangan apa pun adalah
 * yang justru dilarang aturan 4.
 */
export function pesanGalatServer(data: unknown, status: number): string {
  if (typeof data === "object" && data !== null) {
    const pesan = (data as { error?: unknown }).error;
    if (typeof pesan === "string" && pesan.trim()) return pesan;
  }
  return `Server membalas ${status} tanpa keterangan.`;
}
