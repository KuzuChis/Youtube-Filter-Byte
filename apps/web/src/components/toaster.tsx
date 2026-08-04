"use client";

/**
 * Satu-satunya tempat galat muncul di hadapan pengunjung.
 *
 * Aturan 2 di HANDOFF §9.0 — "tidak boleh ada galat yang tidak di-toast" —
 * bergantung pada komponen ini terpasang sekali di layout dan tidak pernah
 * dilepas. Kalau ia hilang, `toast.error()` di seluruh aplikasi berhenti
 * menampilkan apa pun **tanpa melempar galat**, dan halaman kembali diam persis
 * seperti yang dilarang.
 */

import { useTheme } from "next-themes";
import { Toaster as SonnerToaster } from "sonner";

export function Toaster() {
  const { resolvedTheme } = useTheme();

  return (
    <SonnerToaster
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      position="bottom-center"
      richColors
      closeButton
      // 8 detik, bukan 4 bawaannya. Pesan kuota ZeroGPU itu panjang dan memuat
      // jalan keluarnya; pesan yang hilang sebelum selesai dibaca sama saja
      // dengan tidak pernah ditampilkan.
      duration={8_000}
      toastOptions={{
        style: {
          fontFamily: "var(--font-roboto)",
        },
      }}
    />
  );
}
