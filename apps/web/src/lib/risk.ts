/**
 * Perhitungan risiko user.
 *
 * Ambang batasnya dipertahankan dari versi Streamlit (legacy pages.py:233-241)
 * agar angka di portfolio konsisten dengan yang tertulis di skripsi.
 */

export type RiskLevel = "SAFE" | "WARNING" | "DANGEROUS";

export interface RiskStats {
  total: number;
  blocked: number;
  /** 0–100. Bernilai 0 bila user belum pernah berkomentar. */
  percent: number;
  level: RiskLevel;
}

export function riskLevel(percent: number): RiskLevel {
  if (percent > 50) return "DANGEROUS";
  if (percent > 0) return "WARNING";
  return "SAFE";
}

export function computeRisk(total: number, blocked: number): RiskStats {
  // User tanpa komentar dianggap SAFE, bukan dibagi nol.
  if (total <= 0) {
    return { total: 0, blocked: 0, percent: 0, level: "SAFE" };
  }

  const percent = (blocked / total) * 100;
  return { total, blocked, percent, level: riskLevel(percent) };
}
