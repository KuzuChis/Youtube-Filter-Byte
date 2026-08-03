import { describe, expect, it } from "vitest";

import {
  COMMENT_LIMIT_PER_WINDOW,
  checkCommentRate,
  quotaStatus,
  windowStart,
} from "./rate-limit";

describe("checkCommentRate", () => {
  it("mengizinkan pengunjung yang belum berkomentar", () => {
    expect(checkCommentRate(0).allowed).toBe(true);
  });

  it("masih mengizinkan tepat sebelum batas", () => {
    expect(checkCommentRate(COMMENT_LIMIT_PER_WINDOW - 1).allowed).toBe(true);
  });

  it("menolak tepat di batas", () => {
    // Hitungannya adalah komentar yang SUDAH ada. Saat sudah ada 10, yang
    // ke-11 inilah yang sedang diminta — jadi batasnya tercapai di sini.
    expect(checkCommentRate(COMMENT_LIMIT_PER_WINDOW).allowed).toBe(false);
  });

  it("menolak di atas batas", () => {
    expect(checkCommentRate(COMMENT_LIMIT_PER_WINDOW + 5).allowed).toBe(false);
  });

  it("menyebutkan angka batasnya di pesan penolakan", () => {
    const result = checkCommentRate(COMMENT_LIMIT_PER_WINDOW);
    if (result.allowed) throw new Error("seharusnya ditolak");
    expect(result.error).toContain(String(COMMENT_LIMIT_PER_WINDOW));
  });

  it("tidak menyalahkan layanan AI — batas ini soal database, bukan model", () => {
    // Sejak browser yang memanggil model, kuota ZeroGPU tidak ada hubungannya
    // dengan batas ini. Pesan yang menyebut layanan AI membuat pengunjung
    // mengira modelnya sedang mati padahal masih hidup — dan itu justru
    // merusak hal yang ingin dipamerkan project ini.
    const result = checkCommentRate(COMMENT_LIMIT_PER_WINDOW);
    if (result.allowed) throw new Error("seharusnya ditolak");
    expect(result.error).not.toMatch(/layanan AI/i);
  });
});

describe("quotaStatus", () => {
  // Dipakai endpoint preflight. Composer memanggilnya SEBELUM inferensi, karena
  // sejak browser yang memanggil model, tamu yang sudah kena batas akan
  // membakar satu run ZeroGPU-nya (jatah anonim cuma ±5 sehari) hanya untuk
  // menerima 429 sesudahnya.
  it("melaporkan jatah penuh untuk pengunjung baru", () => {
    expect(quotaStatus(0)).toEqual({
      limit: COMMENT_LIMIT_PER_WINDOW,
      used: 0,
      remaining: COMMENT_LIMIT_PER_WINDOW,
      allowed: true,
    });
  });

  it("mengurangi sisa jatah sesuai yang sudah terpakai", () => {
    const status = quotaStatus(3);
    expect(status.used).toBe(3);
    expect(status.remaining).toBe(COMMENT_LIMIT_PER_WINDOW - 3);
    expect(status.allowed).toBe(true);
  });

  it("menutup jatah tepat di batas", () => {
    const status = quotaStatus(COMMENT_LIMIT_PER_WINDOW);
    expect(status.remaining).toBe(0);
    expect(status.allowed).toBe(false);
  });

  it("tidak pernah melaporkan sisa negatif", () => {
    // Bisa terjadi kalau batasnya diturunkan sementara komentar lama masih
    // berada di dalam jendela satu jam. Angka negatif di UI hanya membingungkan.
    expect(quotaStatus(COMMENT_LIMIT_PER_WINDOW + 5).remaining).toBe(0);
  });

  it("sepakat dengan checkCommentRate untuk hitungan yang sama", () => {
    for (const count of [0, 1, 9, 10, 11, 50]) {
      expect(quotaStatus(count).allowed).toBe(checkCommentRate(count).allowed);
    }
  });
});

describe("windowStart", () => {
  it("mundur tepat satu jam", () => {
    const now = new Date("2026-07-31T10:00:00Z");
    expect(windowStart(now).toISOString()).toBe("2026-07-31T09:00:00.000Z");
  });
});
