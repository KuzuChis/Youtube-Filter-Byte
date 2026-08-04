import type { Metadata } from "next";

import { ConfusionHeatmap } from "@/components/admin/confusion-heatmap";
import { ModelPicker } from "@/components/admin/model-picker";
import { ModelSummary } from "@/components/admin/model-summary";
import { PerLabelTable } from "@/components/admin/per-label-table";
import { listModels } from "@/db/queries";
import { requireAdminPage } from "@/lib/guards";

export const metadata: Metadata = { title: "Model Evaluation · Byte Filter AI" };

/**
 * Halaman pertama admin, sama seperti Streamlit (`pages.py:149`, default
 * `admin_page = 'View Model Evaluation'`).
 *
 * Server Component: `listModels()` dipanggil langsung, bukan lewat
 * `GET /api/admin/models` — keduanya di proses yang sama, dan satu lompatan HTTP
 * ke diri sendiri hanya menambah latensi (HANDOFF §8).
 */
export default async function ModelEvaluationPage({
  searchParams,
}: {
  // searchParams adalah Promise di Next.js 16 — HANDOFF §5.3.
  searchParams: Promise<{ model?: string }>;
}) {
  await requireAdminPage();

  const [models, { model: diminta }] = await Promise.all([
    listModels(),
    searchParams,
  ]);

  if (models.length === 0) {
    return (
      <>
        <h1 className="text-xl font-medium tracking-tight">View Model Evaluation</h1>
        <p className="mt-4 rounded-xl border border-line px-4 py-3 text-sm text-muted">
          Tidak ada model yang ditemukan di database. Jalankan{" "}
          <code className="font-mono">npm run db:seed</code> untuk mengisi baris
          modelnya.
        </p>
      </>
    );
  }

  // listModels() sudah mengurutkan model aktif lebih dulu, jadi elemen pertama
  // adalah default yang benar. `model` dari URL bisa berisi apa saja — id yang
  // tidak dikenal jatuh ke default alih-alih membuat halaman kosong.
  const terpilih = models.find((m) => m.id === diminta) ?? models[0];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-medium tracking-tight">View Model Evaluation</h1>
        <p className="mt-1 text-sm text-muted">
          Angka hasil evaluasi model, dibaca dari database.
        </p>
      </div>

      {models.length > 1 ? (
        <ModelPicker models={models} selected={terpilih.id} />
      ) : null}

      <section>
        <h2 className="text-sm text-muted">
          Evaluation Metrics for{" "}
          <code className="font-mono text-foreground">{terpilih.id}</code>
          {terpilih.isActive ? (
            <span className="ml-2 rounded-full border border-safe-line bg-safe-soft px-2 py-0.5 text-xs text-safe">
              Aktif
            </span>
          ) : null}
        </h2>
        <p className="mt-1 text-xs text-muted">
          Repo: <code className="font-mono">{terpilih.hfRepo}</code>
        </p>
        <div className="mt-3">
          <PerLabelTable model={terpilih} />
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm text-muted">Summary</h2>
        <ModelSummary model={terpilih} />
      </section>

      <section>
        <h2 className="mb-3 text-sm text-muted">Confusion Matrix</h2>
        <ConfusionHeatmap model={terpilih} />
      </section>

      {terpilih.notes ? (
        <section>
          <h2 className="mb-2 text-sm text-muted">Catatan</h2>
          <p className="text-sm">{terpilih.notes}</p>
        </section>
      ) : null}
    </div>
  );
}
