/**
 * Jeda antar pengecekan kesiapan layanan ML — berbatas, dengan sengaja.
 *
 * Space ZeroGPU gratis tidur setelah lama tidak dipakai, dan model dimuat
 * sebelum servernya berdiri. Karena itu pengunjung pertama sesudah masa sepi
 * mendapati composer yang belum bisa dipakai, dan halaman perlu menanyakan
 * ulang beberapa kali sampai model siap.
 *
 * Perhitungan berhentinya tinggal di fungsi murni ini, bukan di dalam
 * `useEffect`. Alasannya aturan 3 di HANDOFF §9.0 — permintaan langsung user:
 * "jangan sampai ada infinite loop". Di dalam efek React, batas seperti ini
 * tidak bisa diuji dan satu suntingan ceroboh cukup untuk menghapusnya tanpa
 * ada yang menangkap.
 *
 * Dua rem yang berdiri sendiri: waktu berjalan **dan** jumlah percobaan. Yang
 * kedua ada karena yang pertama berasal dari `Date.now()` milik pemanggil — tab
 * yang tertidur atau jam sistem yang mundur bisa membuatnya berbohong; hitungan
 * percobaan tidak bisa.
 *
 * Endpoint yang di-poll (`GET /api/ml/health`) sengaja tidak menyentuh
 * database, jadi pengulangan ini tidak menahan Neon tetap bangun. Membaca
 * komentar juga tidak pernah bergantung padanya.
 *
 * Fungsi murni, tanpa impor apa pun.
 */

export const INTERVAL_POLL_MS = 3_000;

/**
 * 90 detik. Cold start Space belum pernah diukur sesudah tidur (HANDOFF §11);
 * angka ±40 detik yang ditampilkan banner masih perkiraan, jadi batas ini
 * memberi ruang dua kali lipatnya sebelum menyerah dan menyerahkan keputusan
 * ke pengunjung lewat tombol coba lagi manual.
 */
export const BATAS_TUNGGU_MS = 90_000;

export const MAX_PERCOBAAN = BATAS_TUNGGU_MS / INTERVAL_POLL_MS;

/**
 * Berapa milidetik lagi sebelum pengecekan berikutnya — atau `null` yang
 * berarti **berhenti** dan tampilkan pesan gagal beserta tombol coba lagi.
 *
 * @param percobaan       banyaknya pengecekan yang sudah dijalankan
 * @param sudahBerapaLama milidetik sejak pengecekan pertama
 */
export function jedaBerikutnya(
  percobaan: number,
  sudahBerapaLama: number,
): number | null {
  // Masukan rusak menghentikan polling, bukan melanjutkannya selamanya.
  if (!Number.isFinite(percobaan) || !Number.isFinite(sudahBerapaLama)) {
    return null;
  }
  if (percobaan < 0 || sudahBerapaLama < 0) return null;

  if (percobaan >= MAX_PERCOBAAN) return null;

  // Pengecekan yang akan mendarat lewat dari batas tidak dijadwalkan sama
  // sekali — lebih jujur daripada menjadwalkannya lalu membuangnya.
  if (sudahBerapaLama + INTERVAL_POLL_MS > BATAS_TUNGGU_MS) return null;

  return INTERVAL_POLL_MS;
}
