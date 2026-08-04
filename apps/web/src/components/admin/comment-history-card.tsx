"use client";

import Link from "next/link";

import { waktuRelatif } from "@/lib/relative-time";

export interface RiwayatKomentar {
  id: number;
  videoId: string;
  videoTitle: string;
  text: string;
  isSafe: boolean;
  confidence: number;
  latencyMs: number;
  modelId: string | null;
  isSeed: boolean;
  createdAt: string;
}

/**
 * Satu komentar di riwayat admin — `render_user_detail_view()` di
 * `pages.py:271-307`: kartu bergaris hijau/merah, badge `AMAN` / `JUDI ONLINE`,
 * id model, dan teksnya. **Read-only**, sama seperti di sana.
 *
 * Teksnya utuh, termasuk untuk komentar yang diblokir. Itu memang guna halaman
 * ini, dan tidak melanggar kontrak `reveal` di `lib/comments.ts` — kontrak itu
 * membatasi jalur publik, bukan konteks admin. Tidak ada blur di sini: yang
 * membaca sudah lewat requireAdminPage().
 */
export function CommentHistoryCard({ komentar }: { komentar: RiwayatKomentar }) {
  const judi = !komentar.isSafe;

  return (
    <article
      className={`rounded-xl border-l-4 px-4 py-3 ${
        judi
          ? "border-l-danger bg-danger-soft"
          : "border-l-safe bg-safe-soft"
      }`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <span className={`font-medium ${judi ? "text-danger" : "text-safe"}`}>
          {judi ? "JUDI ONLINE" : "AMAN"}
        </span>
        <span className="font-mono text-muted">
          {(komentar.confidence * 100).toFixed(1)}%
        </span>
        <span className="font-mono text-muted">{komentar.latencyMs} ms</span>
        <span className="text-muted">
          Model: <code className="font-mono">{komentar.modelId ?? "—"}</code>
        </span>
        <span className="text-muted">{waktuRelatif(komentar.createdAt)}</span>
        {komentar.isSeed ? (
          <span className="rounded-full border border-line px-1.5 py-0.5 text-[0.65rem] tracking-wide text-muted uppercase">
            seed
          </span>
        ) : null}
      </div>

      <p className="mt-2 text-sm break-words">{komentar.text}</p>

      <Link
        href={`/watch/${komentar.videoId}`}
        className="mt-2 inline-block text-xs text-muted underline decoration-line underline-offset-2 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {komentar.videoTitle}
      </Link>
    </article>
  );
}
