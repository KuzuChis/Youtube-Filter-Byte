"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { bacaJson, pesanGalatServer } from "@/lib/fetch-json";
import { deleteRefusalReason } from "@/lib/user-delete";

/**
 * Tombol hapus user — `pages.py:260-269`, termasuk konfirmasi Ya/Batal-nya.
 *
 * Alasan penolakannya datang dari `lib/user-delete.ts`, **modul yang sama yang
 * dipakai server**. Tombol yang mati di sini bukan pengaman: route DELETE
 * menerima id apa pun dari siapa pun yang sudah login, dan kredensial admin
 * memang dipajang di form login. Yang menjaga adalah server; yang dilakukan di
 * sini hanya menjelaskan lebih awal supaya pengunjung tidak menekan tombol yang
 * pasti ditolak.
 */
export function DeleteUserButton({
  userId,
  username,
  role,
  hasSeedComments,
}: {
  userId: number;
  username: string;
  role: "guest" | "admin";
  hasSeedComments: boolean;
}) {
  const router = useRouter();
  const [konfirmasi, setKonfirmasi] = useState(false);
  const [sibuk, setSibuk] = useState(false);

  const alasan = deleteRefusalReason({ role, hasSeedComments });

  if (alasan) {
    return (
      <span
        title={alasan}
        className="inline-flex cursor-not-allowed items-center gap-1.5 text-xs text-muted"
      >
        <Trash2 className="size-3.5" aria-hidden />
        Dilindungi
      </span>
    );
  }

  async function hapus() {
    if (sibuk) return;
    setSibuk(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error(pesanGalatServer(await bacaJson(res), res.status));
        return;
      }
      const data = (await bacaJson(res)) as { deletedComments?: number } | null;
      toast.success(`User ${username} dihapus.`, {
        description:
          data?.deletedComments === undefined
            ? undefined
            : `${data.deletedComments} komentarnya ikut terhapus.`,
      });
      setKonfirmasi(false);
      // Tabelnya dirender di server, jadi refresh() yang mengambil ulang datanya.
      router.refresh();
    } catch (error) {
      // Tidak ada catch yang menelan — aturan 2 & 4 §9.0.
      toast.error(
        error instanceof Error ? error.message : `Gagal menghapus ${username}.`,
      );
    } finally {
      setSibuk(false);
    }
  }

  if (!konfirmasi) {
    return (
      <button
        type="button"
        onClick={() => setKonfirmasi(true)}
        className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-muted transition-colors hover:bg-danger-soft hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <Trash2 className="size-3.5" aria-hidden />
        Hapus
      </button>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      <span className="text-danger">Hapus?</span>
      <button
        type="button"
        onClick={hapus}
        disabled={sibuk}
        className="inline-flex items-center gap-1 rounded-lg border border-danger-line bg-danger-soft px-2 py-1 text-danger disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {sibuk ? <Loader2 className="size-3 animate-spin" aria-hidden /> : null}
        Ya
      </button>
      <button
        type="button"
        onClick={() => setKonfirmasi(false)}
        disabled={sibuk}
        className="rounded-lg border border-line px-2 py-1 text-muted disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        Batal
      </button>
    </span>
  );
}
