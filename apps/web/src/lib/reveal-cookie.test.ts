import { describe, expect, it } from "vitest";

import {
  REVEAL_COOKIE,
  REVEAL_MAX_AGE,
  bacaRevealDariHeader,
  bacaRevealDariNilai,
  serialisasiRevealCookie,
} from "./reveal-cookie";

describe("bacaRevealDariNilai", () => {
  it("membaca '1' sebagai menyala", () => {
    expect(bacaRevealDariNilai("1")).toBe(true);
  });

  it("membaca '0' sebagai mati", () => {
    expect(bacaRevealDariNilai("0")).toBe(false);
  });

  it("mati bila cookie-nya belum ada", () => {
    // Default harus mati. Ini bukan selera: dengan reveal menyala, teks
    // komentar judi ikut dikirim ke browser — lihat kontrak di lib/comments.ts.
    // Pengunjung yang belum memilih apa pun tidak boleh mendapatkannya.
    expect(bacaRevealDariNilai(undefined)).toBe(false);
    expect(bacaRevealDariNilai(null)).toBe(false);
  });

  it("mati untuk nilai apa pun selain '1'", () => {
    expect(bacaRevealDariNilai("true")).toBe(false);
    expect(bacaRevealDariNilai("")).toBe(false);
    expect(bacaRevealDariNilai("11")).toBe(false);
  });
});

describe("bacaRevealDariHeader", () => {
  it("menemukan cookie di antara cookie lain", () => {
    expect(bacaRevealDariHeader(`bfai_gid=deadbeef; ${REVEAL_COOKIE}=1; x=y`)).toBe(
      true,
    );
  });

  it("menemukan cookie di posisi pertama", () => {
    expect(bacaRevealDariHeader(`${REVEAL_COOKIE}=1; bfai_gid=deadbeef`)).toBe(true);
  });

  it("menemukan cookie di posisi terakhir tanpa spasi", () => {
    expect(bacaRevealDariHeader(`bfai_gid=deadbeef;${REVEAL_COOKIE}=1`)).toBe(true);
  });

  it("membaca nilai '0' sebagai mati", () => {
    expect(bacaRevealDariHeader(`${REVEAL_COOKIE}=0`)).toBe(false);
  });

  it("tidak tertukar dengan cookie yang namanya berakhiran sama", () => {
    // Tanpa pencocokan nama yang utuh, `bukan_bfai_reveal=1` akan menyalakan
    // Moderator's View untuk pengunjung yang tidak pernah memintanya.
    expect(bacaRevealDariHeader(`bukan_${REVEAL_COOKIE}=1`)).toBe(false);
  });

  it("tidak tertukar dengan cookie yang namanya berawalan sama", () => {
    expect(bacaRevealDariHeader(`${REVEAL_COOKIE}_lama=1`)).toBe(false);
  });

  it("mati untuk header kosong atau tidak ada", () => {
    expect(bacaRevealDariHeader("")).toBe(false);
    expect(bacaRevealDariHeader(null)).toBe(false);
    expect(bacaRevealDariHeader(undefined)).toBe(false);
  });
});

describe("serialisasiRevealCookie", () => {
  it("menulis '1' saat menyala", () => {
    expect(serialisasiRevealCookie(true)).toContain(`${REVEAL_COOKIE}=1`);
  });

  it("menulis '0' saat mati, bukan menghapus cookie-nya", () => {
    // Menghapusnya akan membuat "sengaja dimatikan" tidak bisa dibedakan dari
    // "belum pernah memilih". Keduanya memang berperilaku sama sekarang, tapi
    // menyimpan pilihannya membuat toggle tetap konsisten kalau default-nya
    // suatu saat berubah.
    expect(serialisasiRevealCookie(false)).toContain(`${REVEAL_COOKIE}=0`);
  });

  it("berlaku untuk seluruh situs", () => {
    expect(serialisasiRevealCookie(true)).toContain("Path=/");
  });

  it("bertahan satu tahun", () => {
    expect(serialisasiRevealCookie(true)).toContain(`Max-Age=${REVEAL_MAX_AGE}`);
    expect(REVEAL_MAX_AGE).toBe(60 * 60 * 24 * 365);
  });

  it("memakai SameSite=Lax", () => {
    expect(serialisasiRevealCookie(true)).toContain("SameSite=Lax");
  });

  it("tidak httpOnly — memang harus terbaca script", () => {
    // Ini preferensi tampilan, bukan identitas. Toggle-nya berjalan di browser
    // dan harus bisa menulis sendiri tanpa satu putaran ke server.
    expect(serialisasiRevealCookie(true)).not.toContain("HttpOnly");
  });
});

describe("perjalanan pulang-pergi", () => {
  it("apa yang ditulis bisa dibaca kembali", () => {
    for (const nyala of [true, false]) {
      // Persis bentuk yang dilakukan browser: document.cookie menerima string
      // beratribut, lalu mengembalikannya sebagai pasangan nama=nilai saja.
      const ditulis = serialisasiRevealCookie(nyala);
      const [pasangan] = ditulis.split(";");
      expect(bacaRevealDariHeader(pasangan)).toBe(nyala);
    }
  });
});
