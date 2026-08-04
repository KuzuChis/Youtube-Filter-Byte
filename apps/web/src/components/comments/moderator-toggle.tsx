"use client";

import { Loader2 } from "lucide-react";

/**
 * Satu sakelar, dua tampilan kolom komentar.
 *
 * **Mati** — tiruan YouTube yang sunyi: komentar terblokir menyusut jadi satu
 * baris abu-abu. **Nyala** — komentar itu terbuka sebagai kartu bergaris merah
 * berikut skornya. Keduanya sudah disetujui user lewat mockup.
 *
 * Sakelar ini bukan hiasan CSS: ia menentukan apakah server ikut mengirimkan
 * teks komentar yang diblokir sama sekali (lihat lib/comments.ts). Karena itu
 * menekannya memerlukan satu putaran ke server, dan tombolnya dimatikan selama
 * putaran itu — supaya keadaan yang tampil selalu keadaan yang benar-benar
 * dipegang server.
 */
export function ModeratorToggle({
  nyala,
  sibuk,
  onUbah,
}: {
  nyala: boolean;
  sibuk: boolean;
  onUbah: (nyala: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={nyala}
      disabled={sibuk}
      onClick={() => onUbah(!nyala)}
      className="inline-flex items-center gap-2.5 rounded-full bg-surface px-3 py-1.5 text-xs transition-colors hover:text-foreground disabled:cursor-wait disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <span
        aria-hidden
        className={`relative h-4 w-7 shrink-0 rounded-full transition-colors ${
          nyala ? "bg-accent" : "bg-muted/50"
        }`}
      >
        <span
          className={`absolute top-0.5 size-3 rounded-full bg-background transition-all ${
            nyala ? "left-3.5" : "left-0.5"
          }`}
        />
      </span>

      <span className="font-medium">Moderator&apos;s View</span>

      <span className={nyala ? "text-safe" : "text-muted"}>
        {nyala ? "nyala" : "mati"}
      </span>

      {sibuk ? <Loader2 className="size-3.5 animate-spin text-muted" aria-hidden /> : null}
    </button>
  );
}
