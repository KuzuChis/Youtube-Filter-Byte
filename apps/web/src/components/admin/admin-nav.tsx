"use client";

import { LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { bacaJson, pesanGalatServer } from "@/lib/fetch-json";

/**
 * Sidebar admin — pengganti `st.sidebar.radio` di `pages.py:160`.
 *
 * Ketiga tujuannya sama dengan `page_options` di sana, dan urutannya juga sama.
 * Komponen klien karena ia butuh `usePathname()` untuk menandai halaman aktif;
 * datanya sendiri tidak ada, jadi tidak ada yang perlu diambil di sini.
 */
const HALAMAN = [
  { href: "/admin", label: "Model Evaluation" },
  { href: "/admin/users", label: "Manage User" },
  { href: "/admin/check-text", label: "Check Text" },
];

export function AdminNav({ username }: { username: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [keluar, setKeluar] = useState(false);

  async function logout() {
    if (keluar) return;
    setKeluar(true);
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) {
        // Gagal logout bukan hal yang boleh diam: pengunjung akan mengira ia
        // sudah keluar padahal cookie sesinya masih hidup.
        toast.error(pesanGalatServer(await bacaJson(res), res.status));
        return;
      }
      router.replace("/");
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal keluar dari sesi admin.",
      );
    } finally {
      setKeluar(false);
    }
  }

  return (
    <nav className="flex shrink-0 flex-col gap-1 border-line md:w-56 md:border-r md:pr-4">
      <p className="px-3 pb-2 text-xs tracking-wide text-muted uppercase">
        Admin Panel
      </p>

      <div className="flex flex-row gap-1 overflow-x-auto md:flex-col md:overflow-visible">
        {HALAMAN.map((halaman) => {
          // Pencocokan tepat, bukan startsWith: "/admin" adalah awalan dari
          // semua halaman lain, dan dengan startsWith ia akan selalu tampak aktif.
          const aktif = pathname === halaman.href;
          return (
            <Link
              key={halaman.href}
              href={halaman.href}
              aria-current={aktif ? "page" : undefined}
              className={`rounded-lg px-3 py-2 text-sm whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                aktif
                  ? "bg-surface font-medium text-foreground"
                  : "text-muted hover:bg-surface hover:text-foreground"
              }`}
            >
              {halaman.label}
            </Link>
          );
        })}
      </div>

      <div className="mt-2 border-t border-line pt-3 md:mt-auto">
        <p className="truncate px-3 pb-2 text-xs text-muted">
          Masuk sebagai <span className="text-foreground">{username}</span>
        </p>
        <button
          type="button"
          onClick={logout}
          disabled={keluar}
          className="inline-flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:bg-surface hover:text-foreground disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <LogOut className="size-4" aria-hidden />
          Log Out
        </button>
      </div>
    </nav>
  );
}
