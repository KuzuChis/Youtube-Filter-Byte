import { describe, expect, it } from "vitest";

import { type SortableUser, filterUsers, sortUsers } from "./user-table";

function baris(
  username: string,
  total: number,
  blocked: number,
  percent: number,
  lastCommentAt: string | null = "2026-08-01T00:00:00.000Z",
): SortableUser {
  return { username, risk: { total, blocked, percent }, lastCommentAt };
}

const ROWS = [
  baris("budi_santoso", 6, 4, 66.7, "2026-08-03T10:00:00.000Z"),
  baris("Ani", 4, 0, 0, "2026-08-01T10:00:00.000Z"),
  baris("citra_dewi", 5, 5, 100, "2026-08-02T10:00:00.000Z"),
];

describe("filterUsers", () => {
  it("tanpa kata kunci mengembalikan semuanya", () => {
    expect(filterUsers(ROWS, "")).toHaveLength(3);
    expect(filterUsers(ROWS, "   ")).toHaveLength(3);
  });

  it("mencocokkan potongan di tengah username", () => {
    expect(filterUsers(ROWS, "santoso").map((r) => r.username)).toEqual([
      "budi_santoso",
    ]);
  });

  it("tidak peduli besar kecil huruf", () => {
    // Username seed huruf kecil, tapi yang mengetik di kotak cari manusia.
    expect(filterUsers(ROWS, "ANI").map((r) => r.username)).toEqual(["Ani"]);
    expect(filterUsers(ROWS, "CiTrA").map((r) => r.username)).toEqual([
      "citra_dewi",
    ]);
  });

  it("mengabaikan spasi di ujung kata kunci", () => {
    expect(filterUsers(ROWS, "  citra  ")).toHaveLength(1);
  });

  it("tanpa kecocokan mengembalikan daftar kosong, bukan semuanya", () => {
    expect(filterUsers(ROWS, "tidak ada")).toEqual([]);
  });

  it("tidak mengubah daftar aslinya", () => {
    const sebelum = ROWS.map((r) => r.username);
    filterUsers(ROWS, "ani");
    expect(ROWS.map((r) => r.username)).toEqual(sebelum);
  });
});

describe("sortUsers", () => {
  it("tidak mengubah daftar aslinya", () => {
    // Array.sort() memilah di tempat. Props dari Server Component tidak boleh
    // diubah diam-diam oleh komponen yang menerimanya.
    const sebelum = ROWS.map((r) => r.username);
    sortUsers(ROWS, "percent", "desc");
    expect(ROWS.map((r) => r.username)).toEqual(sebelum);
  });

  it("menyortir persen risiko turun", () => {
    expect(sortUsers(ROWS, "percent", "desc").map((r) => r.username)).toEqual([
      "citra_dewi",
      "budi_santoso",
      "Ani",
    ]);
  });

  it("menyortir persen risiko naik", () => {
    expect(sortUsers(ROWS, "percent", "asc").map((r) => r.username)).toEqual([
      "Ani",
      "budi_santoso",
      "citra_dewi",
    ]);
  });

  it("menyortir total dan diblokir sebagai angka", () => {
    expect(sortUsers(ROWS, "total", "desc")[0].username).toBe("budi_santoso");
    expect(sortUsers(ROWS, "blocked", "desc")[0].username).toBe("citra_dewi");
  });

  it("menyortir username tanpa peduli besar kecil huruf", () => {
    // Perbandingan mentah menaruh seluruh huruf besar sebelum huruf kecil,
    // sehingga "Ani" akan selalu di atas walau seharusnya di antara.
    expect(sortUsers(ROWS, "username", "asc").map((r) => r.username)).toEqual([
      "Ani",
      "budi_santoso",
      "citra_dewi",
    ]);
    expect(sortUsers(ROWS, "username", "desc").map((r) => r.username)).toEqual([
      "citra_dewi",
      "budi_santoso",
      "Ani",
    ]);
  });

  it("menyortir waktu komentar terakhir sebagai waktu, bukan sebagai teks", () => {
    expect(sortUsers(ROWS, "lastCommentAt", "desc")[0].username).toBe(
      "budi_santoso",
    );
    expect(sortUsers(ROWS, "lastCommentAt", "asc")[0].username).toBe("Ani");
  });

  it("baris tanpa komentar terakhir selalu di bawah, di kedua arah", () => {
    // Kalau null diperlakukan sebagai 0, ia melompat ke puncak saat menyortir
    // naik — dan baris paling kosong justru mendapat tempat paling menonjol.
    const dengan = [...ROWS, baris("kosong", 1, 0, 0, null)];
    expect(sortUsers(dengan, "lastCommentAt", "asc").at(-1)!.username).toBe(
      "kosong",
    );
    expect(sortUsers(dengan, "lastCommentAt", "desc").at(-1)!.username).toBe(
      "kosong",
    );
  });

  it("nilai seri dipecah oleh username supaya urutannya tidak berubah-ubah", () => {
    const seri = [
      baris("zaki", 3, 0, 0),
      baris("adam", 7, 0, 0),
      baris("mira", 5, 0, 0),
    ];
    expect(sortUsers(seri, "percent", "desc").map((r) => r.username)).toEqual([
      "adam",
      "mira",
      "zaki",
    ]);
  });

  it("daftar kosong tetap kosong", () => {
    expect(sortUsers([], "percent", "desc")).toEqual([]);
  });
});
