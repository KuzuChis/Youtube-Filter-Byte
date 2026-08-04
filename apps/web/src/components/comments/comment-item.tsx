"use client";

import { useState } from "react";

import type { SerializedComment } from "@/lib/comments";
import { waktuRelatif } from "@/lib/relative-time";

/**
 * Satu komentar, dalam salah satu dari tiga bentuk.
 *
 * A — **terblokir, Moderator's View mati.** Menyusut jadi satu baris abu-abu
 *     seperti YouTube asli. Teksnya memang tidak ada di browser: server tidak
 *     mengirimnya (lib/comments.ts), jadi "Tampilkan" harus menyalakan
 *     Moderator's View, bukan sekadar melepas blur.
 * B — **terblokir, Moderator's View nyala.** Kartu bergaris merah, teks diblur
 *     sampai diklik, badge label + confidence + waktu inferensi.
 * C — komentar aman. Badge hijau hanya muncul kalau skornya ikut dikirim.
 *
 * Komentar milik pengirim sendiri selalu memakai bentuk B walau toggle-nya
 * mati. Itu bukan kelalaian: yang komentarnya disaring berhak melihat
 * alasannya, dan efek sampingnya melayani kriteria #3 — orang yang menempel
 * spam judol langsung melihat AI bekerja tanpa perlu menemukan toggle-nya
 * dulu.
 */
export function CommentItem({
  komentar,
  milikSendiri,
  onMintaReveal,
}: {
  komentar: SerializedComment;
  milikSendiri: boolean;
  onMintaReveal: () => void;
}) {
  const [terbuka, setTerbuka] = useState(false);

  // Skor hanya ada kalau server mengirimnya: Moderator's View nyala, atau ini
  // komentar milik pengirimnya sendiri.
  const skor = komentar.moderation;

  if (komentar.blocked && komentar.text === null) {
    return (
      <li className="flex items-center gap-2 py-2.5 text-sm text-muted">
        <span aria-hidden>🛡️</span>
        <span>Komentar disembunyikan oleh sistem moderasi</span>
        <button
          type="button"
          onClick={onMintaReveal}
          className="font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Tampilkan
        </button>
      </li>
    );
  }

  return (
    <li className="flex gap-3 py-2.5">
      <Avatar nama={komentar.author} bahaya={komentar.blocked} />

      <div
        className={`min-w-0 flex-1 ${
          komentar.blocked
            ? "rounded-r-lg border-l-[3px] border-danger bg-danger-soft px-3 py-2"
            : ""
        }`}
      >
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-[13px] font-medium">@{komentar.author}</span>
          <span className="text-xs text-muted" suppressHydrationWarning>
            {waktuRelatif(komentar.createdAt)}
          </span>
          {milikSendiri ? (
            <span className="rounded bg-surface px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-muted">
              Komentar kamu
            </span>
          ) : null}
          {skor ? <Badge judi={komentar.blocked} confidence={skor.confidence} /> : null}
        </div>

        <p
          className={`mt-0.5 whitespace-pre-wrap break-words text-sm leading-snug ${
            komentar.blocked && !terbuka ? "teks-diblur" : ""
          }`}
        >
          {komentar.text}
        </p>

        {komentar.blocked || skor ? (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-muted">
            {komentar.blocked ? (
              <button
                type="button"
                onClick={() => setTerbuka((buka) => !buka)}
                className="text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {terbuka ? "Sembunyikan teks" : "Klik untuk lihat teks"}
              </button>
            ) : null}
            {skor ? (
              <span className="font-mono">Inferensi {skor.latencyMs} ms</span>
            ) : null}
          </div>
        ) : null}
      </div>
    </li>
  );
}

function Badge({ judi, confidence }: { judi: boolean; confidence: number }) {
  const persen = (confidence * 100).toFixed(1);

  return (
    <span
      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] font-bold tracking-wide ${
        judi
          ? "border border-danger-line bg-danger-soft text-danger"
          : "border border-safe-line bg-safe-soft text-safe"
      }`}
    >
      <span aria-hidden>{judi ? "⚠" : "✓"}</span>
      {judi ? "JUDI" : "AMAN"} <span className="font-mono">{persen}%</span>
    </span>
  );
}

/**
 * Warna avatar diturunkan dari nama penulisnya, jadi satu orang selalu mendapat
 * warna yang sama di seluruh halaman tanpa perlu disimpan di mana pun.
 */
const GRADASI = [
  "from-[#3ea6ff] to-[#065fd4]",
  "from-[#7c5cff] to-[#4b2ecc]",
  "from-[#f2a154] to-[#c96b1b]",
  "from-[#2eb67d] to-[#137a52]",
];

function Avatar({ nama, bahaya }: { nama: string; bahaya: boolean }) {
  let jumlah = 0;
  for (const huruf of nama) jumlah += huruf.charCodeAt(0);

  const warna = bahaya
    ? "from-[#f2545b] to-[#b3262c]"
    : GRADASI[jumlah % GRADASI.length];

  return (
    <span
      aria-hidden
      className={`flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-sm font-bold text-white ${warna}`}
    >
      {nama.replace(/^guest_/, "").charAt(0).toUpperCase()}
    </span>
  );
}
