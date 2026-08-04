import type { Model } from "@/db/schema";
import { confusionMatrix } from "@/lib/model-metrics";

/**
 * Confusion matrix sebagai heatmap 2×2.
 *
 * Versi Streamlit memajang PNG dari `model_visuals/<id>_confusion_matrix.png`
 * (`pages.py:209-212`), yang berarti gambarnya harus ikut di-deploy dan bisa
 * kedaluwarsa terhadap angka di database. Di sini angkanya dibaca dari
 * `tp/fp/fn/tn` — informasi yang sama, sumber yang tidak bisa berselisih.
 *
 * Warnanya menandai benar/salah, dan pekatnya mengikuti besar sel. Keduanya
 * hiasan; yang membawa arti tetap angkanya, karena FP=2 dan FN=1 di sini terlalu
 * kecil untuk terlihat sebagai warna sekalipun.
 */
export function ConfusionHeatmap({ model }: { model: Model }) {
  const matrix = confusionMatrix(model);

  if (!matrix) {
    return (
      <p className="rounded-xl border border-line px-4 py-3 text-sm text-muted">
        Model ini belum punya angka confusion matrix di database, jadi tidak ada
        yang bisa digambar. Menggambarnya dari data separuh hanya menghasilkan
        persen yang berbohong.
      </p>
    );
  }

  const terbesar = Math.max(...matrix.cells.map((c) => c.count), 1);

  return (
    <div className="overflow-x-auto">
      <table className="border-collapse text-sm">
        {/* Angka ditulis tanpa pemisah ribuan. Bukan kelalaian: `toLocaleString("id-ID")`
            menulis 2486 sebagai "2.486", dan titik itu bersebelahan langsung dengan
            "82.54%" yang titiknya adalah pemisah desimal — satu karakter dengan dua
            arti dalam satu sel. Angka di sini paling banyak empat digit, jadi
            pemisahnya tidak dibutuhkan, dan titik tetap berarti desimal seperti di
            seluruh aplikasi dan seperti angka skripsi. */}
        <caption className="pb-2 text-left text-xs text-muted">
          Baris = label sebenarnya, kolom = tebakan model. Judi = kelas positif.{" "}
          {matrix.total} sampel uji.
        </caption>
        <thead>
          <tr>
            <td />
            <th scope="col" className="px-3 pb-2 text-xs font-medium text-muted">
              Prediksi: Bukan Judi
            </th>
            <th scope="col" className="px-3 pb-2 text-xs font-medium text-muted">
              Prediksi: Judi
            </th>
          </tr>
        </thead>
        <tbody>
          {(["Bukan Judi", "Judi"] as const).map((aktual) => (
            <tr key={aktual}>
              <th
                scope="row"
                className="pr-3 text-right text-xs font-medium whitespace-nowrap text-muted"
              >
                Aktual: {aktual}
              </th>
              {matrix.cells
                .filter((cell) => cell.actual === aktual)
                .map((cell) => (
                  <td key={cell.key} className="p-1">
                    <div
                      className={`min-w-32 rounded-lg border px-3 py-3 text-center ${
                        cell.correct
                          ? "border-safe-line"
                          : "border-danger-line"
                      }`}
                      style={{
                        // Pekat mengikuti besar sel terhadap sel terbesar.
                        // color-mix dipakai supaya warnanya tetap datang dari
                        // token tema, bukan dari hex yang diketik di komponen.
                        backgroundColor: `color-mix(in srgb, var(--${
                          cell.correct ? "safe" : "danger"
                        }) ${(8 + 42 * (cell.count / terbesar)).toFixed(1)}%, transparent)`,
                      }}
                    >
                      <span className="block font-mono text-lg">{cell.count}</span>
                      <span className="block font-mono text-xs text-muted">
                        {cell.percent.toFixed(2)}%
                      </span>
                      <span className="mt-1 block text-[0.65rem] tracking-wide text-muted uppercase">
                        {cell.key}
                      </span>
                    </div>
                  </td>
                ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
