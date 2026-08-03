import { describe, expect, it } from "vitest";

import { MAX_LATENCY_MS, normalizeReportedPrediction } from "./prediction";

const KNOWN = ["Model_ByT5_v1"] as const;

/** Bentuk yang dikirim composer, disalin dari respons API Gradio. */
const laporanJudi = {
  label: "judi",
  confidence: 0.9999997615814209,
  latencyMs: 565,
  modelId: "Model_ByT5_v1",
};

function terima(input: unknown) {
  const hasil = normalizeReportedPrediction(input, KNOWN);
  if (!hasil.ok) throw new Error(`seharusnya diterima, ditolak: ${hasil.error}`);
  return hasil.value;
}

function tolak(input: unknown) {
  const hasil = normalizeReportedPrediction(input, KNOWN);
  if (hasil.ok) throw new Error("seharusnya ditolak");
  return hasil.error;
}

describe("normalizeReportedPrediction — label", () => {
  it("memetakan judi ke isSafe false", () => {
    expect(terima(laporanJudi).isSafe).toBe(false);
  });

  it("memetakan aman ke isSafe true", () => {
    expect(terima({ ...laporanJudi, label: "aman" }).isSafe).toBe(true);
  });

  it("memaafkan huruf besar dan spasi di sekitar label", () => {
    expect(terima({ ...laporanJudi, label: "  Judi " }).isSafe).toBe(false);
  });

  it("menolak label di luar judi/aman", () => {
    // Berbeda dari labelToIsSafe() di lib/ml.ts, yang menganggap apa pun selain
    // "judi" sebagai aman. Sikap longgar itu benar untuk keluaran model kita
    // sendiri, tapi berbahaya untuk nilai yang datang dari browser: satu salah
    // ketik akan diam-diam tersimpan sebagai komentar aman.
    expect(tolak({ ...laporanJudi, label: "spam" })).toContain("label");
  });

  it("menolak label yang bukan string", () => {
    expect(tolak({ ...laporanJudi, label: 1 })).toContain("label");
  });
});

describe("normalizeReportedPrediction — confidence", () => {
  it("meneruskan confidence yang sah apa adanya", () => {
    expect(terima(laporanJudi).confidence).toBe(0.9999997615814209);
  });

  it("menerima kedua ujung rentang", () => {
    expect(terima({ ...laporanJudi, confidence: 0 }).confidence).toBe(0);
    expect(terima({ ...laporanJudi, confidence: 1 }).confidence).toBe(1);
  });

  it("menolak confidence di atas 1", () => {
    // Inilah yang mencemari angka rata-rata di halaman Overview admin kalau
    // dibiarkan lewat. Label boleh dipalsukan — itu trade-off yang sudah
    // disepakati — tapi tidak ada alasan ikut menerima angka yang mustahil.
    expect(tolak({ ...laporanJudi, confidence: 999 })).toContain("confidence");
  });

  it("menolak confidence negatif", () => {
    expect(tolak({ ...laporanJudi, confidence: -0.1 })).toContain("confidence");
  });

  it("menolak confidence NaN", () => {
    expect(tolak({ ...laporanJudi, confidence: NaN })).toContain("confidence");
  });

  it("menolak confidence yang bukan angka", () => {
    expect(tolak({ ...laporanJudi, confidence: "0.9" })).toContain("confidence");
  });
});

describe("normalizeReportedPrediction — latencyMs", () => {
  it("meneruskan latensi yang sah apa adanya", () => {
    expect(terima(laporanJudi).latencyMs).toBe(565);
  });

  it("membulatkan latensi pecahan", () => {
    // Kolomnya integer di Postgres. Membulatkan di sini lebih baik daripada
    // menyerahkan nasibnya ke driver.
    expect(terima({ ...laporanJudi, latencyMs: 32.7 }).latencyMs).toBe(33);
  });

  it("menolak latensi negatif", () => {
    expect(tolak({ ...laporanJudi, latencyMs: -1 })).toContain("latensi");
  });

  it("menolak latensi yang melebihi batas masuk akal", () => {
    expect(tolak({ ...laporanJudi, latencyMs: MAX_LATENCY_MS + 1 })).toContain(
      "latensi",
    );
  });
});

describe("normalizeReportedPrediction — modelId", () => {
  it("menerima model yang dikenal server", () => {
    expect(terima(laporanJudi).modelId).toBe("Model_ByT5_v1");
  });

  it("membuang model yang tidak dikenal menjadi null", () => {
    // Kolom model_id punya foreign key ke tabel models. Tanpa penyaringan ini
    // satu nilai karangan dari browser menjadi pelanggaran FK di Postgres —
    // yaitu exception yang tidak tertangani dan 500 tanpa isi yang bisa
    // di-toast, persis yang dilarang aturan 4 di HANDOFF §9.0.
    expect(terima({ ...laporanJudi, modelId: "'; drop table" }).modelId).toBeNull();
  });

  it("menerima laporan tanpa modelId", () => {
    expect(terima({ ...laporanJudi, modelId: null }).modelId).toBeNull();
  });

  it("membuang modelId saat server belum punya satu pun baris model", () => {
    const hasil = normalizeReportedPrediction(laporanJudi, []);
    if (!hasil.ok) throw new Error("seharusnya diterima");
    expect(hasil.value.modelId).toBeNull();
  });
});

describe("normalizeReportedPrediction — bentuk laporan", () => {
  it("menolak laporan yang hilang", () => {
    expect(tolak(undefined)).toContain("prediction");
  });

  it("menolak laporan yang bukan objek", () => {
    expect(tolak("judi")).toContain("prediction");
  });

  it("menolak null", () => {
    expect(tolak(null)).toContain("prediction");
  });
});
