/**
 * Mencari dan menyortir tabel User Risk.
 *
 * Ada di `lib/` dan bukan di dalam komponennya karena inilah satu-satunya bagian
 * tabel yang punya logika: sisanya JSX. Tanpa import apa pun, jadi bisa diuji
 * tanpa React maupun Postgres.
 *
 * Semua fungsi di sini **mengembalikan array baru**. Datanya datang sebagai
 * props dari Server Component, dan `Array.prototype.sort()` memilah di tempat —
 * mengubahnya diam-diam adalah bug yang hanya muncul saat render berikutnya.
 */

export type SortKey =
  | "username"
  | "total"
  | "blocked"
  | "percent"
  | "lastCommentAt";
export type SortDir = "asc" | "desc";

/**
 * Bentuk minimum yang dibutuhkan, bukan `UserRiskRow` utuh — supaya modul ini
 * tidak ikut bergantung pada skema database.
 */
export interface SortableUser {
  username: string;
  risk: { total: number; blocked: number; percent: number };
  lastCommentAt: string | null;
}

export function filterUsers<T extends SortableUser>(
  rows: T[],
  query: string,
): T[] {
  const kata = query.trim().toLowerCase();
  if (!kata) return [...rows];
  return rows.filter((row) => row.username.toLowerCase().includes(kata));
}

export function sortUsers<T extends SortableUser>(
  rows: T[],
  key: SortKey,
  dir: SortDir,
): T[] {
  const arah = dir === "asc" ? 1 : -1;

  return [...rows].sort((a, b) => {
    // Baris tanpa nilai selalu di bawah, di KEDUA arah. Urutannya karena itu
    // ditentukan di sini, sebelum arah ikut dikalikan — kalau null hanya
    // diperlakukan sebagai nilai ekstrem, arah akan membalikkannya juga dan
    // baris paling kosong mendapat tempat paling menonjol.
    const kosong = kosongTerakhir(nilaiKosong(a, key), nilaiKosong(b, key));
    if (kosong !== 0) return kosong;

    const selisih = bandingkan(a, b, key) * arah;
    if (selisih !== 0) return selisih;

    // Pemecah seri yang tetap, dan sengaja TIDAK ikut dikalikan arah, supaya
    // urutan baris bernilai sama tidak berubah-ubah antar render.
    return namaCompare(a.username, b.username);
  });
}

/** null bila baris ini tidak punya nilai untuk kolom yang sedang disortir. */
function nilaiKosong(row: SortableUser, key: SortKey): string | null {
  return key === "lastCommentAt" ? row.lastCommentAt : "";
}

function kosongTerakhir(a: string | null, b: string | null): number {
  if (a === null && b !== null) return 1;
  if (b === null && a !== null) return -1;
  return 0;
}

function bandingkan(a: SortableUser, b: SortableUser, key: SortKey): number {
  switch (key) {
    case "username":
      return namaCompare(a.username, b.username);
    case "total":
      return a.risk.total - b.risk.total;
    case "blocked":
      return a.risk.blocked - b.risk.blocked;
    case "percent":
      return a.risk.percent - b.risk.percent;
    case "lastCommentAt":
      // Sebagai waktu, bukan sebagai teks. Keduanya-null sudah tersaring di
      // atas; sisanya pasti punya nilai.
      if (a.lastCommentAt === null || b.lastCommentAt === null) return 0;
      return Date.parse(a.lastCommentAt) - Date.parse(b.lastCommentAt);
  }
}

/**
 * Perbandingan mentah menaruh seluruh huruf besar sebelum huruf kecil, sehingga
 * "Ani" selalu di puncak walau seharusnya di antara "adi" dan "budi".
 */
function namaCompare(a: string, b: string): number {
  return a.localeCompare(b, "id", { sensitivity: "base" });
}
