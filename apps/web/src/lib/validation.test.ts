import { describe, expect, it } from "vitest";

import { MAX_INPUT_BYTES, byteLength, validateComment } from "./validation";

/**
 * Test ini adalah cermin dari services/ml/tests/test_validation.py.
 * Kalau salah satu sisi diubah, sisi lain harus ikut — kalau tidak, klien
 * akan meloloskan teks yang ditolak server, atau sebaliknya.
 */
describe("validateComment", () => {
  it("menerima komentar wajar", () => {
    const result = validateComment("Videonya bermanfaat banget");
    expect(result).toEqual({ ok: true, text: "Videonya bermanfaat banget" });
  });

  it("merapikan spasi di ujung", () => {
    expect(validateComment("  halo  ")).toEqual({ ok: true, text: "halo" });
  });

  it.each(["", "   ", "\n\t "])("menolak teks kosong: %j", (input) => {
    expect(validateComment(input).ok).toBe(false);
  });

  it("menerima tepat di batas", () => {
    expect(validateComment("a".repeat(MAX_INPUT_BYTES)).ok).toBe(true);
  });

  it("menolak satu byte di atas batas", () => {
    const result = validateComment("a".repeat(MAX_INPUT_BYTES + 1));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/terlalu panjang/);
  });

  it("menghitung batas dalam byte, bukan karakter", () => {
    // Sama persis dengan kasus di test_validation.py: 129 emoji = 516 byte,
    // masih jauh di bawah 512 karakter tapi sudah melewati batas byte.
    const emoji = "🎰".repeat(129);
    expect(emoji.length).toBeLessThan(MAX_INPUT_BYTES);
    expect(byteLength(emoji)).toBeGreaterThan(MAX_INPUT_BYTES);
    expect(validateComment(emoji).ok).toBe(false);
  });
});

describe("byteLength", () => {
  it("menghitung ASCII satu byte per karakter", () => {
    expect(byteLength("halo")).toBe(4);
  });

  it("menghitung emoji empat byte", () => {
    expect(byteLength("🎰")).toBe(4);
  });

  it("menghitung karakter beraksen dua byte", () => {
    expect(byteLength("é")).toBe(2);
  });
});
