"use client";

import Link from "next/link";
import { useEffect } from "react";

import { SiteHeader } from "@/components/site-header";

/**
 * Jaring terakhir untuk galat yang tidak tertangani di mana pun.
 *
 * Aturan 4 di HANDOFF §9.0, permintaan langsung user: *"jika tidak ada error
 * handling untuk kode itu, tampilkan saja error beserta deskripsinya, itu lebih
 * baik dari pada diam saja di satu page."*
 *
 * Karena itu pesan aslinya dipajang apa adanya, bukan diganti "terjadi
 * kesalahan". Halaman ini adalah demo portfolio tanpa data bernilai; tidak ada
 * rahasia yang bocor lewat pesan galat, dan pengunjung yang melihat kalimat
 * sungguhan setidaknya bisa melaporkannya.
 *
 * Next.js hanya merender ini untuk galat yang lolos dari semua penanganan lain.
 * Di produksi ia menyembunyikan pesan galat sisi server dan menggantinya dengan
 * `digest` — itu perilaku Next, bukan pilihan kita, dan `digest` tetap
 * ditampilkan supaya ada yang bisa dicocokkan dengan log.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <>
      <SiteHeader />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-4 px-4 py-16">
        <h1 className="text-xl font-semibold">Halaman ini gagal dimuat</h1>

        <p className="text-sm text-muted">
          Pesan aslinya ada di bawah. Komentar yang sudah tersimpan tidak terpengaruh.
        </p>

        <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-xl border border-danger-line bg-danger-soft p-4 font-mono text-xs text-foreground">
          {error.message || "Galat tanpa pesan."}
          {error.digest ? `\n\ndigest: ${error.digest}` : null}
        </pre>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={reset}
            className="rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Muat ulang halaman
          </button>
          <Link
            href="/"
            className="rounded-full bg-surface px-4 py-2 text-sm transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Kembali ke beranda
          </Link>
        </div>
      </main>
    </>
  );
}
