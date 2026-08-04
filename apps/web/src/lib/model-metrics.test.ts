import { describe, expect, it } from "vitest";

import { KOSONG, confusionMatrix, formatMetric } from "./model-metrics";

describe("formatMetric", () => {
  it("lima desimal, sama seperti versi Streamlit", () => {
    // pages.py memakai .style.format("{:.5f}") dan metric f"{...:.5f}".
    // Angka skripsi 0.99701 kehilangan artinya kalau dibulatkan lebih pendek.
    expect(formatMetric(0.99701)).toBe("0.99701");
    expect(formatMetric(1)).toBe("1.00000");
    expect(formatMetric(0)).toBe("0.00000");
  });

  it("membulatkan, bukan memotong", () => {
    expect(formatMetric(0.997006)).toBe("0.99701");
  });

  it("NULL dari database jadi tanda pisah, bukan NaN", () => {
    // Seluruh kolom metrik di db/schema.ts boleh NULL.
    expect(formatMetric(null)).toBe(KOSONG);
    expect(formatMetric(undefined)).toBe(KOSONG);
  });

  it("nilai tak masuk akal tidak dipajang sebagai angka", () => {
    expect(formatMetric(Number.NaN)).toBe(KOSONG);
    expect(formatMetric(Number.POSITIVE_INFINITY)).toBe(KOSONG);
  });
});

describe("confusionMatrix", () => {
  // Judi = kelas positif, sesuai komentar di db/schema.ts.
  const model = { tp: 500, fp: 2, fn: 1, tn: 497 };

  it("empat sel dalam urutan baca: TN, FP, FN, TP", () => {
    const hasil = confusionMatrix(model);
    expect(hasil?.cells.map((c) => c.key)).toEqual(["tn", "fp", "fn", "tp"]);
  });

  it("total adalah jumlah keempatnya", () => {
    expect(confusionMatrix(model)?.total).toBe(1000);
  });

  it("persen dihitung terhadap total, bukan terhadap baris", () => {
    const cells = confusionMatrix(model)!.cells;
    expect(cells.find((c) => c.key === "tp")!.percent).toBeCloseTo(50, 5);
    expect(cells.find((c) => c.key === "fp")!.percent).toBeCloseTo(0.2, 5);
  });

  it("diagonal ditandai benar, sisanya salah", () => {
    const cells = confusionMatrix(model)!.cells;
    const benar = cells.filter((c) => c.correct).map((c) => c.key);
    expect(benar).toEqual(["tn", "tp"]);
  });

  it("aktual dan prediksi tiap sel tidak tertukar", () => {
    const cells = confusionMatrix(model)!.cells;
    const fp = cells.find((c) => c.key === "fp")!;
    const fn = cells.find((c) => c.key === "fn")!;

    // FP = sebenarnya bukan judi, dituduh judi. Ini arah yang paling mudah
    // terbalik saat heatmap ditulis, dan terbaliknya tidak kelihatan.
    expect(fp.actual).toBe("Bukan Judi");
    expect(fp.predicted).toBe("Judi");
    expect(fn.actual).toBe("Judi");
    expect(fn.predicted).toBe("Bukan Judi");
  });

  it("total nol tidak membagi nol", () => {
    const hasil = confusionMatrix({ tp: 0, fp: 0, fn: 0, tn: 0 });
    expect(hasil?.total).toBe(0);
    expect(hasil?.cells.every((c) => c.percent === 0)).toBe(true);
  });

  it("satu kolom NULL berarti tidak ada matriks yang bisa digambar", () => {
    // Menggambar matriks dari data separuh menghasilkan persen yang berbohong.
    expect(confusionMatrix({ tp: 500, fp: 2, fn: 1, tn: null })).toBeNull();
    expect(confusionMatrix({ tp: null, fp: null, fn: null, tn: null })).toBeNull();
  });

  it("model tanpa kolom confusion sama sekali", () => {
    expect(confusionMatrix({})).toBeNull();
  });
});
