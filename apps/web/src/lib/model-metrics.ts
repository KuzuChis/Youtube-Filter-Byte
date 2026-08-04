/**
 * Menyiapkan angka model untuk ditampilkan di halaman Model Evaluation.
 *
 * Dipisah dari komponennya karena pembulatan dan pembagian terlalu gampang
 * salah untuk dibiarkan tanpa test — dan salahnya tidak kelihatan: `NaN` yang
 * lolos ke layar terlihat seperti bug tampilan, sementara persen yang dihitung
 * terhadap baris alih-alih terhadap total terlihat seperti angka yang benar.
 */

/** Dipajang untuk kolom metrik yang NULL di database. */
export const KOSONG = "—";

/**
 * Lima desimal, mengikuti `pages.py` (`.style.format("{:.5f}")` dan
 * `f"{...:.5f}"`). Bukan selera: 0.99701 kehilangan artinya kalau dibulatkan
 * lebih pendek, dan angka itu yang tertulis di skripsi.
 */
export function formatMetric(value: number | null | undefined): string {
  if (value === null || value === undefined) return KOSONG;
  if (!Number.isFinite(value)) return KOSONG;
  return value.toFixed(5);
}

export type ConfusionKey = "tn" | "fp" | "fn" | "tp";

export interface ConfusionCell {
  key: ConfusionKey;
  /** Label kelas yang sebenarnya. */
  actual: "Bukan Judi" | "Judi";
  /** Label yang ditebak model. */
  predicted: "Bukan Judi" | "Judi";
  count: number;
  /** Terhadap seluruh sampel uji, bukan terhadap barisnya. */
  percent: number;
  /** Sel diagonal. Dipakai heatmap untuk memilih warna. */
  correct: boolean;
}

export interface ConfusionMatrix {
  total: number;
  /** Urutan baca sebuah matriks 2×2 dengan baris = aktual. */
  cells: ConfusionCell[];
}

export interface ConfusionCounts {
  tp?: number | null;
  fp?: number | null;
  fn?: number | null;
  tn?: number | null;
}

/**
 * Empat angka mentah jadi matriks siap dirender, atau null bila salah satunya
 * tidak ada.
 *
 * Judi = kelas positif (lihat komentar di `db/schema.ts`). Menggambar matriks
 * dari data separuh menghasilkan persen yang berbohong, jadi lebih baik
 * halamannya berkata terus terang bahwa angkanya belum lengkap.
 */
export function confusionMatrix(m: ConfusionCounts): ConfusionMatrix | null {
  const { tp, fp, fn, tn } = m;
  if (
    typeof tp !== "number" ||
    typeof fp !== "number" ||
    typeof fn !== "number" ||
    typeof tn !== "number"
  ) {
    return null;
  }

  const total = tn + fp + fn + tp;
  // Model yang belum diuji punya keempat angka nol — bukan kasus mustahil.
  const persen = (count: number) => (total > 0 ? (count / total) * 100 : 0);

  const cells: ConfusionCell[] = [
    { key: "tn", actual: "Bukan Judi", predicted: "Bukan Judi", count: tn },
    { key: "fp", actual: "Bukan Judi", predicted: "Judi", count: fp },
    { key: "fn", actual: "Judi", predicted: "Bukan Judi", count: fn },
    { key: "tp", actual: "Judi", predicted: "Judi", count: tp },
  ].map((cell) => ({
    ...cell,
    percent: persen(cell.count),
    correct: cell.actual === cell.predicted,
  })) as ConfusionCell[];

  return { total, cells };
}
