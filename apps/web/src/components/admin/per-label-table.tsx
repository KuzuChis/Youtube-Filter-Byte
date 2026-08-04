import type { Model } from "@/db/schema";
import { formatMetric } from "@/lib/model-metrics";

/**
 * Metrik per label — `st.dataframe` di `pages.py:194-200`.
 *
 * Nama barisnya `Bukan Judi (0)` / `Judi (1)` dipertahankan beserta angka
 * kelasnya, karena itu yang memberi tahu pembaca kelas mana yang positif.
 */
export function PerLabelTable({ model }: { model: Model }) {
  const baris = [
    {
      label: "Bukan Judi (0)",
      precision: model.precisionBukanJudi,
      recall: model.recallBukanJudi,
      f1: model.f1BukanJudi,
    },
    {
      label: "Judi (1)",
      precision: model.precisionJudi,
      recall: model.recallJudi,
      f1: model.f1Judi,
    },
  ];

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-md border-collapse text-sm">
        <thead>
          <tr className="border-b border-line text-left text-muted">
            <th scope="col" className="py-2 pr-4 font-medium">
              Label
            </th>
            <th scope="col" className="py-2 pr-4 text-right font-medium">
              precision
            </th>
            <th scope="col" className="py-2 pr-4 text-right font-medium">
              recall
            </th>
            <th scope="col" className="py-2 text-right font-medium">
              f1-score
            </th>
          </tr>
        </thead>
        <tbody>
          {baris.map((b) => (
            <tr key={b.label} className="border-b border-line last:border-0">
              <th scope="row" className="py-2 pr-4 text-left font-normal">
                {b.label}
              </th>
              <td className="py-2 pr-4 text-right font-mono">
                {formatMetric(b.precision)}
              </td>
              <td className="py-2 pr-4 text-right font-mono">
                {formatMetric(b.recall)}
              </td>
              <td className="py-2 text-right font-mono">{formatMetric(b.f1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
