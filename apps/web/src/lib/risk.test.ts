import { describe, expect, it } from "vitest";

import { computeRisk, riskLevel } from "./risk";
import { labelToIsSafe } from "./ml";

describe("computeRisk", () => {
  it("user tanpa komentar dianggap SAFE, bukan dibagi nol", () => {
    expect(computeRisk(0, 0)).toEqual({
      total: 0,
      blocked: 0,
      percent: 0,
      level: "SAFE",
    });
  });

  it("menghitung persentase dengan benar", () => {
    const stats = computeRisk(25, 23);
    expect(stats.percent).toBeCloseTo(92, 5);
    expect(stats.level).toBe("DANGEROUS");
  });

  it("tanpa komentar diblokir berarti SAFE", () => {
    expect(computeRisk(34, 0).level).toBe("SAFE");
  });
});

describe("riskLevel", () => {
  // Ambang batas ini dipertahankan dari versi Streamlit agar angka di portfolio
  // konsisten dengan yang tertulis di skripsi.
  it.each([
    [0, "SAFE"],
    [0.1, "WARNING"],
    [50, "WARNING"],
    [50.1, "DANGEROUS"],
    [100, "DANGEROUS"],
  ] as const)("%i%% → %s", (percent, expected) => {
    expect(riskLevel(percent)).toBe(expected);
  });

  it("tepat 50 persen masih WARNING, bukan DANGEROUS", () => {
    // Batasnya "> 50", bukan ">= 50". Mudah terbalik saat ditulis ulang.
    expect(riskLevel(50)).toBe("WARNING");
  });
});

describe("labelToIsSafe", () => {
  // Pemetaan ini adalah titik yang paling mudah terbalik di seluruh aplikasi:
  // label "judi" harus menghasilkan is_safe = false.
  it.each(["judi", "JUDI", " Judi "])("%j → tidak aman", (label) => {
    expect(labelToIsSafe(label)).toBe(false);
  });

  it.each(["aman", "AMAN", " aman "])("%j → aman", (label) => {
    expect(labelToIsSafe(label)).toBe(true);
  });

  it("keluaran tak terduga dianggap aman", () => {
    // Konsisten dengan normalize_label() di sisi Python: bias ke aman.
    expect(labelToIsSafe("entah apa")).toBe(true);
  });
});
