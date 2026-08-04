import Link from "next/link";

import { SiteHeader } from "@/components/site-header";

/**
 * Dirender oleh `notFound()` di `/watch/[videoId]` ketika id video tidak ada di
 * database — mis. tautan lama sesudah seed diganti.
 */
export default function NotFound() {
  return (
    <>
      <SiteHeader />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-4 px-4 py-16">
        <h1 className="text-xl font-semibold">Video ini tidak ada di demo</h1>

        <p className="text-sm text-muted">
          Demo ini berisi tujuh video pilihan. Beranda memutar yang pertama, dan
          sisanya ada di sidebar rekomendasi.
        </p>

        <Link
          href="/"
          className="w-fit rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Kembali ke beranda
        </Link>
      </main>
    </>
  );
}
