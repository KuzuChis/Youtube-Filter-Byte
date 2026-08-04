/**
 * Penjaga route dan halaman yang butuh database. Dipisah dari api.ts supaya
 * modul itu tetap bebas impor dan bisa diuji tanpa Postgres.
 */

import { redirect } from "next/navigation";

import type { User } from "@/db/schema";

import { jsonError } from "./api";
import { getAdminUser } from "./auth";

export type AdminGuard =
  | { ok: true; admin: User }
  | { ok: false; response: Response };

/**
 * Peran dibaca ulang dari database, bukan dari isi token — lihat getAdminUser().
 * Setiap route di /api/admin/* wajib memanggil ini; tidak ada penjagaan
 * terpusat di proxy karena proxy sengaja tidak menyentuh database.
 */
export async function requireAdmin(): Promise<AdminGuard> {
  const admin = await getAdminUser();
  if (!admin) {
    return {
      ok: false,
      response: jsonError("Halaman ini hanya untuk admin.", 401),
    };
  }
  return { ok: true, admin };
}

/**
 * Penjagaan untuk **halaman** admin: mengalihkan ke login, bukan membalas 401.
 *
 * Dipanggil layout `(panel)` **dan** setiap page di dalamnya. Itu bukan
 * kelebihan: sebuah page tidak boleh mengandalkan orang tuanya sudah menjaga,
 * dan ongkosnya hanya satu pembacaan cookie plus satu baris database.
 */
export async function requireAdminPage(): Promise<User> {
  const admin = await getAdminUser();
  if (!admin) redirect("/admin/login");
  return admin;
}
