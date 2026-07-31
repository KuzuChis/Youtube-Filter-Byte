import { describe, expect, it } from "vitest";

import {
  COMMENT_LIMIT_PER_WINDOW,
  checkCommentRate,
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
});

describe("windowStart", () => {
  it("mundur tepat satu jam", () => {
    const now = new Date("2026-07-31T10:00:00Z");
    expect(windowStart(now).toISOString()).toBe("2026-07-31T09:00:00.000Z");
  });
});
