/**
 * Penjaga route yang butuh database. Dipisah dari api.ts supaya modul itu
 * tetap bebas impor dan bisa diuji tanpa Postgres.
 */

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
