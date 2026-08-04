/**
 * Siapa yang boleh dihapus dari halaman Manage User.
 *
 * **Satu aturan, dua pemakai.** `components/admin/delete-user-button.tsx`
 * memakainya untuk mematikan tombol beserta alasannya, dan
 * `app/api/admin/users/[id]/route.ts` memakainya untuk menolak. Kalau aturannya
 * hanya hidup di satu sisi, sisi yang lain akan menyimpang — dan yang menyimpang
 * hampir pasti sisi server, yang justru satu-satunya yang benar-benar menjaga.
 *
 * Tanpa import apa pun, mengikuti pelajaran §5.4: modul yang dipakai bersama
 * klien dan server tidak boleh menyeret apa pun ke bundle.
 */

export const ALASAN_ADMIN = "Akun admin tidak bisa dihapus dari halaman ini.";

/**
 * Kredensial admin dipajang di form login supaya recruiter bisa masuk. Artinya
 * siapa pun bisa masuk — dan tanpa aturan ini satu klik menghapus 11 user seed
 * beserta 40 komentarnya lewat cascade foreign key, lalu demo ini kosong.
 */
export const ALASAN_SEED =
  "User demo tidak bisa dihapus — komentarnyalah yang mengisi dashboard ini.";

export interface DeletableUser {
  role: "guest" | "admin";
  /**
   * Punya setidaknya satu komentar `is_seed = true`. Diturunkan dari komentar,
   * bukan dari kolom di tabel `users`: dua sumber kebenaran untuk fakta yang
   * sama pasti akan menyimpang suatu saat.
   */
  hasSeedComments: boolean;
}

/** Alasan penolakan yang bisa ditampilkan apa adanya, atau null bila boleh dihapus. */
export function deleteRefusalReason(user: DeletableUser): string | null {
  // Peran diperiksa lebih dulu: ia alasan yang lebih mendasar, dan pesannya
  // harus stabil supaya uji HTTP bisa mencocokkannya.
  if (user.role === "admin") return ALASAN_ADMIN;
  if (user.hasSeedComments) return ALASAN_SEED;
  return null;
}
