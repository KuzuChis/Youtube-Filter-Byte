import { describe, expect, it } from "vitest";

import { serializeComment, type CommentRow } from "./comments";

const blocked: CommentRow = {
  id: 1,
  videoId: "PpU1Rxqka5s",
  author: "guest_71afd6",
  text: "situs slot gacor terpercaya minimal deposit 10rb pasti wd",
  isSafe: false,
  confidence: 0.9938,
  latencyMs: 842,
  modelId: "Model_ByT5_v1",
  createdAt: new Date("2026-07-30T10:00:00Z"),
};

const safe: CommentRow = {
  ...blocked,
  id: 2,
  text: "terima kasih sudah mengedukasi soal bahaya judol",
  isSafe: true,
  confidence: 1,
};

describe("serializeComment", () => {
  it("menyembunyikan teks komentar terblokir saat reveal mati", () => {
    const out = serializeComment(blocked, false);

    expect(out.blocked).toBe(true);
    expect(out.text).toBeNull();
  });

  it("menyembunyikan skor komentar terblokir saat reveal mati", () => {
    // Confidence sendiri sudah membocorkan seberapa yakin model — di mode
    // YouTube tiruan tidak ada badge sama sekali, jadi tidak perlu dikirim.
    expect(serializeComment(blocked, false).moderation).toBeNull();
  });

  it("membuka teks dan skor komentar terblokir saat reveal nyala", () => {
    const out = serializeComment(blocked, true);

    expect(out.text).toBe(blocked.text);
    expect(out.moderation).toEqual({
      confidence: 0.9938,
      latencyMs: 842,
      modelId: "Model_ByT5_v1",
    });
  });

  it("selalu mengirim teks komentar aman", () => {
    expect(serializeComment(safe, false).text).toBe(safe.text);
    expect(serializeComment(safe, true).text).toBe(safe.text);
  });

  it("tidak memberi badge pada komentar aman saat reveal mati", () => {
    expect(serializeComment(safe, false).moderation).toBeNull();
    expect(serializeComment(safe, true).moderation).not.toBeNull();
  });

  it("mengirim createdAt sebagai string ISO agar aman di-JSON-kan", () => {
    expect(serializeComment(safe, false).createdAt).toBe(
      "2026-07-30T10:00:00.000Z",
    );
  });
});
