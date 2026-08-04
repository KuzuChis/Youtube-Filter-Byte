"use client";

import { ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";

/** Selewat ini pemutar dianggap tidak akan muncul lagi. */
const BATAS_MUAT_MS = 8_000;

/**
 * Pemutar YouTube resmi, dengan tampilan cadangan bila embed-nya tidak muncul.
 *
 * Cadangannya ada karena kegagalan di sini merusak kesan pertama seluruh
 * halaman — kriteria #2 di HANDOFF §3 — dan bentuk kegagalannya adalah
 * persegi panjang hitam yang tidak menjelaskan apa pun.
 *
 * Yang bisa dan tidak bisa dideteksi, ditulis terus terang: `onLoad` ikut
 * menyala untuk halaman galat milik YouTube sendiri (mis. video yang embed-nya
 * dimatikan pemiliknya), karena isi iframe lintas-domain tidak terbaca. Jadi
 * penghitung waktu ini hanya menangkap kasus iframe yang tidak pernah termuat
 * sama sekali: jaringan diblokir, YouTube tidak terjangkau, pemblokir iklan
 * yang agresif. Untuk sisanya, tautan "Buka di YouTube" di bawah pemutar tetap
 * ada apa pun keadaannya.
 *
 * Batas waktunya sekali jalan, bukan pengulangan — aturan 3 di HANDOFF §9.0.
 */
export function VideoPlayer({ videoId, title }: { videoId: string; title: string }) {
  const [termuat, setTermuat] = useState(false);
  const [menyerah, setMenyerah] = useState(false);

  useEffect(() => {
    if (termuat) return;
    const timer = setTimeout(() => setMenyerah(true), BATAS_MUAT_MS);
    return () => clearTimeout(timer);
  }, [termuat]);

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-surface">
      {menyerah && !termuat ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="text-sm text-muted">
            Pemutar YouTube tidak bisa dimuat di sini. Videonya tetap bisa ditonton
            langsung di YouTube.
          </p>
          <a
            href={`https://www.youtube.com/watch?v=${videoId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Buka di YouTube
            <ExternalLink className="size-4" aria-hidden />
          </a>
        </div>
      ) : (
        <iframe
          key={videoId}
          className="absolute inset-0 size-full"
          src={`https://www.youtube-nocookie.com/embed/${videoId}`}
          title={title}
          onLoad={() => setTermuat(true)}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      )}
    </div>
  );
}
