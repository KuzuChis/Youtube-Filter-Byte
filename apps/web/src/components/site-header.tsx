import Link from "next/link";

import { ThemeToggle } from "./theme-toggle";

/**
 * Baris atas: merek, satu kalimat penjelas, dan pengganti tema.
 *
 * Bukan tiruan header YouTube. Tiruannya berhenti di area tonton — begitu
 * seluruh halaman meniru, pengunjung kehilangan petunjuk bahwa ini karya
 * seseorang dan bukan YouTube yang aneh. Baris ini yang menyebutkan namanya
 * sekali, lalu diam.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1600px] items-center gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          <span aria-hidden className="text-lg leading-none">
            🛡️
          </span>
          <span className="text-base font-medium tracking-tight">Byte Filter AI</span>
        </Link>

        <p className="hidden truncate text-sm text-muted md:block">
          Penyaring komentar promosi judi dengan ByT5
        </p>

        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
