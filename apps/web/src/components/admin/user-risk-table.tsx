"use client";

import { ArrowDown, ArrowUp, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { DeleteUserButton } from "@/components/admin/delete-user-button";
import { RiskBadge, RiskBar } from "@/components/admin/risk-badge";
import type { UserRiskRow } from "@/db/queries";
import { waktuRelatif } from "@/lib/relative-time";
import {
  type SortDir,
  type SortKey,
  filterUsers,
  sortUsers,
} from "@/lib/user-table";

/**
 * Tabel User Risk — pengganti tumpukan kartu di `pages.py:227-269`.
 *
 * Bentuk kartu itu tidak terbaca begitu user-nya belasan, dan sekarang sudah
 * ada 11 baris (spec 2026-07-30 §7 sudah menetapkan tabel dengan alasan itu).
 *
 * Datanya datang **utuh sebagai props** dari Server Component, jadi mencari dan
 * menyortir tidak menyentuh jaringan sama sekali. Logikanya sendiri ada di
 * `lib/user-table.ts` supaya bisa diuji tanpa React; yang tinggal di sini hanya
 * state dan JSX.
 */
const KOLOM: { key: SortKey; label: string; angka: boolean }[] = [
  { key: "username", label: "User", angka: false },
  { key: "total", label: "Komentar", angka: true },
  { key: "blocked", label: "Diblokir", angka: true },
  { key: "percent", label: "Risiko", angka: true },
  { key: "lastCommentAt", label: "Terakhir", angka: true },
];

export function UserRiskTable({ users }: { users: UserRiskRow[] }) {
  const [cari, setCari] = useState("");
  const [key, setKey] = useState<SortKey>("percent");
  const [dir, setDir] = useState<SortDir>("desc");

  const baris = useMemo(
    () => sortUsers(filterUsers(users, cari), key, dir),
    [users, cari, key, dir],
  );

  function sortir(kolom: (typeof KOLOM)[number]) {
    if (kolom.key === key) {
      setDir(dir === "asc" ? "desc" : "asc");
      return;
    }
    setKey(kolom.key);
    // Kolom angka dibuka dari yang terbesar, nama dari A. Membuka kolom risiko
    // dari 0% berarti baris yang paling ingin dilihat justru tersembunyi.
    setDir(kolom.angka ? "desc" : "asc");
  }

  return (
    <div>
      <label className="relative block max-w-xs">
        <Search
          className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted"
          aria-hidden
        />
        <input
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          placeholder="Cari username…"
          aria-label="Cari username"
          className="w-full rounded-lg border border-line bg-surface py-2 pr-3 pl-9 text-sm outline-none placeholder:text-muted focus:border-accent"
        />
      </label>

      <p className="mt-2 text-xs text-muted" role="status">
        {baris.length} dari {users.length} user
        {cari.trim() ? ` cocok dengan “${cari.trim()}”` : ""}
      </p>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-3xl border-collapse text-sm">
          <thead>
            <tr className="border-b border-line text-left">
              {KOLOM.map((kolom) => (
                <th
                  key={kolom.key}
                  scope="col"
                  aria-sort={
                    kolom.key === key
                      ? dir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                  className={`py-2 pr-4 font-medium ${kolom.angka && kolom.key !== "percent" ? "text-right" : ""}`}
                >
                  <button
                    type="button"
                    onClick={() => sortir(kolom)}
                    className="inline-flex items-center gap-1 text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    {kolom.label}
                    {kolom.key === key ? (
                      dir === "asc" ? (
                        <ArrowUp className="size-3" aria-hidden />
                      ) : (
                        <ArrowDown className="size-3" aria-hidden />
                      )
                    ) : null}
                  </button>
                </th>
              ))}
              <th scope="col" className="py-2 pr-4 font-medium text-muted">
                Status
              </th>
              <th scope="col" className="py-2 text-right font-medium text-muted">
                Aksi
              </th>
            </tr>
          </thead>

          <tbody>
            {baris.map((user) => (
              <tr key={user.id} className="border-b border-line last:border-0">
                <td className="py-2.5 pr-4">
                  {/* Tautan, bukan baris yang bisa diklik: yang terakhir tidak
                      terjangkau keyboard dan tidak bisa dibuka di tab baru. */}
                  <Link
                    href={`/admin/users/${user.id}`}
                    className="font-medium hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    {user.username}
                  </Link>
                  {user.role === "admin" ? (
                    <span className="ml-2 rounded-full border border-line px-1.5 py-0.5 text-[0.65rem] tracking-wide text-muted uppercase">
                      admin
                    </span>
                  ) : null}
                </td>
                <td className="py-2.5 pr-4 text-right font-mono">
                  {user.risk.total}
                </td>
                <td className="py-2.5 pr-4 text-right font-mono">
                  {user.risk.blocked}
                </td>
                <td className="py-2.5 pr-4">
                  <RiskBar level={user.risk.level} percent={user.risk.percent} />
                </td>
                <td className="py-2.5 pr-4 text-right whitespace-nowrap text-muted">
                  {user.lastCommentAt ? waktuRelatif(user.lastCommentAt) : "—"}
                </td>
                <td className="py-2.5 pr-4">
                  <RiskBadge level={user.risk.level} />
                </td>
                <td className="py-2.5 text-right whitespace-nowrap">
                  <DeleteUserButton
                    userId={user.id}
                    username={user.username}
                    role={user.role}
                    hasSeedComments={user.hasSeedComments}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {baris.length === 0 ? (
        <p className="mt-4 rounded-xl border border-line px-4 py-3 text-sm text-muted">
          Tidak ada username yang cocok.
        </p>
      ) : null}
    </div>
  );
}
