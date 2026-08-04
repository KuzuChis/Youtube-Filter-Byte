import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CommentHistoryCard } from "@/components/admin/comment-history-card";
import { RiskBadge, RiskBar } from "@/components/admin/risk-badge";
import { commentsByUser, getUserById } from "@/db/queries";
import { requireAdminPage } from "@/lib/guards";
import { computeRisk } from "@/lib/risk";

export const metadata: Metadata = { title: "Riwayat Komentar · Byte Filter AI" };

/**
 * Riwayat komentar satu user — `render_user_detail_view()` di `pages.py:271`.
 *
 * Read-only, sama seperti di sana: tidak ada tombol hapus komentar.
 */
export default async function UserHistoryPage({
  params,
}: {
  // params adalah Promise di Next.js 16 — HANDOFF §5.3.
  params: Promise<{ id: string }>;
}) {
  await requireAdminPage();

  const { id } = await params;
  const userId = Number(id);
  // Id yang bukan angka tidak perlu menyentuh database sama sekali.
  if (!Number.isInteger(userId) || userId <= 0) notFound();

  const user = await getUserById(userId);
  if (!user) notFound();

  const komentar = await commentsByUser(userId);
  // Dihitung dari baris yang sama yang sedang ditampilkan, bukan lewat query
  // agregat kedua — dua angka dari dua sumber pasti akan berselisih suatu saat.
  const risk = computeRisk(
    komentar.length,
    komentar.filter((k) => !k.isSafe).length,
  );

  return (
    <div className="space-y-5">
      <Link
        href="/admin/users"
        className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Kembali ke Daftar User
      </Link>

      <div>
        <h1 className="text-xl font-medium tracking-tight">
          Riwayat Komentar: <code className="font-mono">{user.username}</code>
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted">
          <span>
            {risk.total} komentar · {risk.blocked} diblokir
          </span>
          <RiskBar level={risk.level} percent={risk.percent} />
          <RiskBadge level={risk.level} />
        </div>
      </div>

      {komentar.length === 0 ? (
        <p className="rounded-xl border border-line px-4 py-3 text-sm text-muted">
          User ini belum memiliki riwayat komentar.
        </p>
      ) : (
        <div className="space-y-3">
          {komentar.map((k) => (
            <CommentHistoryCard
              key={k.id}
              komentar={{ ...k, createdAt: k.createdAt.toISOString() }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
