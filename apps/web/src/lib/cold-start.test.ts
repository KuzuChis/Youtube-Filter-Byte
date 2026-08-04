import { describe, expect, it } from "vitest";

import {
  BATAS_TUNGGU_MS,
  INTERVAL_POLL_MS,
  MAX_PERCOBAAN,
  jedaBerikutnya,
} from "./cold-start";

describe("jedaBerikutnya — selama masih dalam batas", () => {
  it("menjadwalkan pengecekan pertama satu interval lagi", () => {
    expect(jedaBerikutnya(0, 0)).toBe(INTERVAL_POLL_MS);
  });

  it("mempertahankan interval yang sama di tengah jalan", () => {
    expect(jedaBerikutnya(5, 15_000)).toBe(INTERVAL_POLL_MS);
  });

  it("masih menjadwalkan pengecekan yang akan mendarat tepat di batas", () => {
    const tepatSebelum = BATAS_TUNGGU_MS - INTERVAL_POLL_MS;
    expect(jedaBerikutnya(29, tepatSebelum)).toBe(INTERVAL_POLL_MS);
  });
});

describe("jedaBerikutnya — berhenti", () => {
  it("berhenti begitu pengecekan berikutnya akan melewati batas", () => {
    // Aturan 3 di HANDOFF §9.0. Batasnya sengaja tinggal di fungsi murni ini,
    // bukan di dalam useEffect: di sana ia tidak bisa diuji, dan satu suntingan
    // ceroboh cukup untuk mengubahnya jadi loop abadi tanpa ada yang tahu.
    const lewatSedikit = BATAS_TUNGGU_MS - INTERVAL_POLL_MS + 1;
    expect(jedaBerikutnya(29, lewatSedikit)).toBeNull();
  });

  it("berhenti tepat di batas", () => {
    expect(jedaBerikutnya(30, BATAS_TUNGGU_MS)).toBeNull();
  });

  it("berhenti jauh sesudah batas", () => {
    expect(jedaBerikutnya(999, BATAS_TUNGGU_MS * 10)).toBeNull();
  });

  it("berhenti karena jumlah percobaan meski waktunya mengaku masih awal", () => {
    // Dua rem yang berdiri sendiri. Waktu yang dilaporkan pemanggil berasal
    // dari Date.now(), dan tab yang tertidur atau jam yang mundur bisa
    // membuatnya berbohong. Hitungan percobaan tidak bisa.
    expect(jedaBerikutnya(MAX_PERCOBAAN, 0)).toBeNull();
  });
});

describe("jedaBerikutnya — masukan yang tidak masuk akal", () => {
  it("berhenti untuk waktu negatif", () => {
    // Gagal tertutup: masukan yang rusak menghentikan polling, bukan
    // melanjutkannya selamanya.
    expect(jedaBerikutnya(1, -1)).toBeNull();
  });

  it("berhenti untuk percobaan negatif", () => {
    expect(jedaBerikutnya(-1, 0)).toBeNull();
  });

  it("berhenti untuk NaN", () => {
    expect(jedaBerikutnya(NaN, 0)).toBeNull();
    expect(jedaBerikutnya(0, NaN)).toBeNull();
  });
});

describe("tetapan", () => {
  it("memakai interval 3 detik dan batas 90 detik seperti di spec", () => {
    expect(INTERVAL_POLL_MS).toBe(3_000);
    expect(BATAS_TUNGGU_MS).toBe(90_000);
  });

  it("menurunkan jumlah percobaan maksimum dari keduanya", () => {
    // Kalau salah satunya diubah, yang lain ikut — tidak ada angka ketiga yang
    // bisa diam-diam menyimpang.
    expect(MAX_PERCOBAAN).toBe(BATAS_TUNGGU_MS / INTERVAL_POLL_MS);
  });
});
