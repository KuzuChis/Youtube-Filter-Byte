"use client";

import { useRouter } from "next/navigation";

/**
 * Pemilih versi model — `st.selectbox` di `pages.py:188`.
 *
 * Pilihannya disimpan di URL (`/admin?model=<id>`), bukan di state komponen.
 * Dengan begitu halaman metriknya tetap dirender di server: yang berpindah
 * hanya alamatnya, dan tautan ke satu model tertentu bisa dibagikan.
 *
 * Komponen ini **tidak dirender saat hanya ada satu model** — lihat pemanggilnya.
 * `<select>` beropsi tunggal terlihat seperti kontrol yang rusak.
 */
export function ModelPicker({
  models,
  selected,
}: {
  models: { id: string; isActive: boolean }[];
  selected: string;
}) {
  const router = useRouter();

  return (
    <label className="block">
      <span className="text-sm text-muted">Pilih Versi Model</span>
      <select
        value={selected}
        onChange={(e) => router.replace(`/admin?model=${encodeURIComponent(e.target.value)}`)}
        className="mt-1 block w-full max-w-sm rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
      >
        {models.map((model) => (
          <option key={model.id} value={model.id}>
            {model.id} ({model.isActive ? "Aktif" : "Non-Aktif"})
          </option>
        ))}
      </select>
    </label>
  );
}
