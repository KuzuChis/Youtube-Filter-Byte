import { describe, expect, it } from "vitest";

import { waktuRelatif } from "./relative-time";

/** Titik acuan tetap supaya hasilnya tidak bergantung pada kapan test dijalankan. */
const SEKARANG = new Date("2026-08-04T12:00:00Z");

function lalu(ms: number): string {
  return new Date(SEKARANG.getTime() - ms).toISOString();
}

const DETIK = 1_000;
const MENIT = 60 * DETIK;
const JAM = 60 * MENIT;
const HARI = 24 * JAM;

describe("waktuRelatif", () => {
  it("menyebut yang baru terjadi sebagai 'baru saja'", () => {
    expect(waktuRelatif(lalu(5 * DETIK), SEKARANG)).toBe("baru saja");
    expect(waktuRelatif(lalu(59 * DETIK), SEKARANG)).toBe("baru saja");
  });

  it("menghitung menit", () => {
    expect(waktuRelatif(lalu(MENIT), SEKARANG)).toBe("1 menit lalu");
    expect(waktuRelatif(lalu(59 * MENIT), SEKARANG)).toBe("59 menit lalu");
  });

  it("menghitung jam", () => {
    expect(waktuRelatif(lalu(JAM), SEKARANG)).toBe("1 jam lalu");
    expect(waktuRelatif(lalu(23 * JAM), SEKARANG)).toBe("23 jam lalu");
  });

  it("menghitung hari", () => {
    expect(waktuRelatif(lalu(HARI), SEKARANG)).toBe("1 hari lalu");
    expect(waktuRelatif(lalu(6 * HARI), SEKARANG)).toBe("6 hari lalu");
  });

  it("menghitung minggu", () => {
    expect(waktuRelatif(lalu(7 * HARI), SEKARANG)).toBe("1 minggu lalu");
    expect(waktuRelatif(lalu(21 * HARI), SEKARANG)).toBe("3 minggu lalu");
  });

  it("menghitung bulan", () => {
    expect(waktuRelatif(lalu(30 * HARI), SEKARANG)).toBe("1 bulan lalu");
    expect(waktuRelatif(lalu(300 * HARI), SEKARANG)).toBe("10 bulan lalu");
  });

  it("menghitung tahun", () => {
    expect(waktuRelatif(lalu(365 * HARI), SEKARANG)).toBe("1 tahun lalu");
    expect(waktuRelatif(lalu(3 * 365 * HARI), SEKARANG)).toBe("3 tahun lalu");
  });

  it("memperlakukan waktu di masa depan sebagai 'baru saja'", () => {
    // Jam browser pengunjung bisa berbeda beberapa detik dari jam server.
    // "dalam 4 detik" pada komentar yang baru saja dikirim terbaca seperti bug.
    expect(waktuRelatif(new Date(SEKARANG.getTime() + 4 * DETIK).toISOString(), SEKARANG)).toBe(
      "baru saja",
    );
  });

  it("mengembalikan string kosong untuk tanggal yang tidak terbaca", () => {
    // Bukan "Invalid Date" yang bocor ke layar.
    expect(waktuRelatif("bukan tanggal", SEKARANG)).toBe("");
  });
});
