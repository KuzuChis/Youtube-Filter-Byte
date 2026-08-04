"use client";

import { Loader2, TriangleAlert } from "lucide-react";

import { useStatusMl } from "./ml-status";

/**
 * Banner cold start.
 *
 * Space ZeroGPU gratis tidur setelah lama tidak dipakai, dan modelnya dimuat
 * sebelum server berdiri — jadi pengunjung pertama sesudah masa sepi memang
 * harus menunggu. Yang tidak boleh terjadi adalah ia menunggu tanpa tahu
 * sedang menunggu apa.
 *
 * Tidak muncul sama sekali saat model siap, dan **tidak pernah menghalangi
 * pembacaan komentar**: komentar datang dari database, bukan dari layanan ML.
 */
export function MlStatusBanner() {
  const { keadaan, pesan, cobaLagi } = useStatusMl();

  if (keadaan === "siap" || keadaan === "memeriksa") return null;

  const menyerah = keadaan === "menyerah";

  return (
    <div
      role="status"
      className={`mt-4 flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 text-sm ${
        menyerah
          ? "border-danger-line bg-danger-soft"
          : "border-line bg-surface"
      }`}
    >
      {menyerah ? (
        <TriangleAlert className="size-4 shrink-0 text-danger" aria-hidden />
      ) : (
        <Loader2 className="size-4 shrink-0 animate-spin text-muted" aria-hidden />
      )}

      <p className="min-w-0 flex-1">
        {menyerah
          ? "Layanan AI belum siap setelah 90 detik. Kolom komentar tetap bisa dibaca, tapi pengiriman komentar baru dimatikan sampai layanannya menjawab."
          : (pesan ?? "Membangunkan model AI…")}
      </p>

      {menyerah ? (
        <button
          type="button"
          onClick={cobaLagi}
          className="shrink-0 rounded-full bg-foreground px-3 py-1.5 text-xs font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Periksa lagi
        </button>
      ) : null}

      {/* Pesan terakhir tetap ditampilkan sesudah menyerah — di situlah alasan
          sebenarnya tersimpan, dan menghapusnya berarti menyisakan kegagalan
          tanpa keterangan. */}
      {menyerah && pesan ? (
        <p className="w-full font-mono text-xs text-muted">{pesan}</p>
      ) : null}
    </div>
  );
}
