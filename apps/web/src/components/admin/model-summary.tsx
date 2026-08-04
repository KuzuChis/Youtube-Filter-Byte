import type { Model } from "@/db/schema";
import { formatMetric } from "@/lib/model-metrics";

/**
 * Empat kartu ringkasan — `st.metric` di `pages.py:203-207`.
 *
 * Label dan presisinya dipertahankan apa adanya, termasuk "Weighted AVG":
 * itulah yang tertulis di skripsi, dan angka 0.99701 kehilangan artinya kalau
 * dibulatkan lebih pendek.
 */
export function ModelSummary({ model }: { model: Model }) {
  const kartu = [
    { label: "Accuracy", value: model.accuracy },
    { label: "Weighted AVG Precision", value: model.precisionAvg },
    { label: "Weighted AVG Recall", value: model.recallAvg },
    { label: "Weighted AVG F1-Score", value: model.f1Avg },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {kartu.map((k) => (
        <div key={k.label} className="rounded-xl border border-line px-4 py-3">
          <p className="text-xs text-muted">{k.label}</p>
          <p className="mt-1 font-mono text-lg">{formatMetric(k.value)}</p>
        </div>
      ))}
    </div>
  );
}
