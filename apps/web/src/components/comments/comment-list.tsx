"use client";

import type { SerializedComment } from "@/lib/comments";

import { CommentItem } from "./comment-item";

export function CommentList({
  komentar,
  idMilikSendiri,
  onMintaReveal,
}: {
  komentar: SerializedComment[];
  idMilikSendiri: ReadonlySet<number>;
  onMintaReveal: () => void;
}) {
  if (komentar.length === 0) {
    return (
      <p className="py-8 text-sm text-muted">
        Belum ada komentar di video ini. Kirim satu di atas — coba juga teks spam
        judol untuk melihat model menyaringnya.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-line/60">
      {komentar.map((satu) => (
        <CommentItem
          key={satu.id}
          komentar={satu}
          milikSendiri={idMilikSendiri.has(satu.id)}
          onMintaReveal={onMintaReveal}
        />
      ))}
    </ul>
  );
}
