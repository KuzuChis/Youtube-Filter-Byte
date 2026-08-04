import { describe, expect, it } from "vitest";

import { ALASAN_ADMIN, ALASAN_SEED, deleteRefusalReason } from "./user-delete";

/**
 * Aturan ini punya dua pemakai: UI mematikan tombol beserta alasannya, dan
 * route DELETE menolak. Test di sini adalah kontrak di antara keduanya —
 * kalau salah satu sisi berhenti memakai modul ini, aturannya akan menyimpang
 * tanpa ada yang menangkapnya.
 */
describe("deleteRefusalReason", () => {
  it("tamu biasa boleh dihapus", () => {
    expect(
      deleteRefusalReason({ role: "guest", hasSeedComments: false }),
    ).toBeNull();
  });

  it("admin ditolak", () => {
    expect(deleteRefusalReason({ role: "admin", hasSeedComments: false })).toBe(
      ALASAN_ADMIN,
    );
  });

  it("pemilik komentar seed ditolak", () => {
    expect(deleteRefusalReason({ role: "guest", hasSeedComments: true })).toBe(
      ALASAN_SEED,
    );
  });

  it("admin yang juga punya komentar seed ditolak sebagai admin", () => {
    // Urutannya bukan selera: peran adalah alasan yang lebih mendasar, dan
    // pesannya harus stabil supaya uji HTTP bisa mencocokkannya.
    expect(deleteRefusalReason({ role: "admin", hasSeedComments: true })).toBe(
      ALASAN_ADMIN,
    );
  });

  it("kedua alasan berupa kalimat, bukan kode", () => {
    // Keduanya ditampilkan apa adanya ke pengunjung — aturan 4 §9.0.
    for (const alasan of [ALASAN_ADMIN, ALASAN_SEED]) {
      expect(alasan.length).toBeGreaterThan(20);
      expect(alasan.trimEnd().endsWith(".")).toBe(true);
    }
  });
});
