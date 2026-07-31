/**
 * Identitas pengguna — hanya untuk sisi server.
 *
 * Dua peran saja: `guest` dan `admin`. Tidak ada registrasi publik, jadi tidak
 * ada peran ketiga yang perlu diurus.
 *
 * Baris `users` untuk tamu dibuat **malas** — baru saat ia benar-benar menulis
 * komentar. Dokumentasi Next 16 melarang I/O database di dalam proxy, sehingga
 * proxy hanya memasang cookie dan pembuatan barisnya terjadi di route handler.
 * Efek sampingnya justru bagus: pengunjung yang cuma membaca tidak meninggalkan
 * baris sampah di database.
 */

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";

import { db } from "@/db";
import { users, type User } from "@/db/schema";
import {
  ADMIN_COOKIE,
  GUEST_COOKIE,
  guestUsername,
  verifyAdminSession,
} from "./session";

export const BCRYPT_ROUNDS = 10;

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export async function verifyPassword(
  plain: string,
  hash: string | null,
): Promise<boolean> {
  if (!hash) return false;
  return bcrypt.compare(plain, hash);
}

/** ID tamu dari cookie. null bila proxy belum sempat memasangnya. */
export async function getGuestId(): Promise<string | null> {
  const store = await cookies();
  return store.get(GUEST_COOKIE)?.value ?? null;
}

/** Admin yang sedang login, atau null. Memverifikasi tanda tangan JWT-nya. */
export async function getAdminUser(): Promise<User | null> {
  const store = await cookies();
  const claims = await verifyAdminSession(store.get(ADMIN_COOKIE)?.value);
  if (!claims) return null;

  const [row] = await db
    .select()
    .from(users)
    .where(eq(users.username, claims.username))
    .limit(1);

  // Token bisa saja masih sah padahal usernya sudah dihapus atau
  // diturunkan perannya — database yang menentukan, bukan token.
  return row?.role === "admin" ? row : null;
}

/**
 * Ambil baris user tamu, buat bila belum ada.
 *
 * Dipanggil hanya dari jalur tulis (mengirim komentar). Menulis ke database,
 * jadi jangan dipanggil dari Server Component yang seharusnya cuma membaca.
 */
export async function getOrCreateGuestUser(guestId: string): Promise<User> {
  const username = guestUsername(guestId);

  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.username, username))
    .limit(1);
  if (existing) return existing;

  // onConflictDoNothing menangani balapan antara dua request bersamaan dari
  // tamu yang sama — misalnya klik kirim dua kali dengan cepat.
  const [created] = await db
    .insert(users)
    .values({ username, role: "guest" })
    .onConflictDoNothing({ target: users.username })
    .returning();
  if (created) return created;

  const [afterRace] = await db
    .select()
    .from(users)
    .where(eq(users.username, username))
    .limit(1);
  if (!afterRace) {
    throw new Error(`Gagal membuat user tamu '${username}'.`);
  }
  return afterRace;
}

export interface Viewer {
  role: "guest" | "admin";
  username: string;
  /** null bila baris user-nya belum pernah dibuat (tamu yang belum berkomentar). */
  id: number | null;
}

/**
 * Siapa yang sedang melihat halaman. Aman dipanggil dari Server Component —
 * hanya membaca, tidak pernah menulis.
 */
export async function getViewer(): Promise<Viewer | null> {
  const admin = await getAdminUser();
  if (admin) {
    return { role: "admin", username: admin.username, id: admin.id };
  }

  const guestId = await getGuestId();
  if (!guestId) return null;

  const username = guestUsername(guestId);
  const [row] = await db
    .select()
    .from(users)
    .where(eq(users.username, username))
    .limit(1);

  return { role: "guest", username, id: row?.id ?? null };
}
