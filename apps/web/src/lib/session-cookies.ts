/**
 * Nama cookie, opsinya, dan pembangkit ID tamu.
 *
 * Sengaja dipisah dari session.ts dan **tanpa dependensi apa pun**.
 *
 * proxy.ts mengimpor dari sini. Kalau modul ini ikut memuat `jose`, seluruh
 * pustaka itu terseret ke bundle proxy dan gagal di-resolve
 * ("Can't resolve '../../util/errors.js'") — dan karena matcher proxy mencakup
 * semua route, kegagalannya merobohkan seluruh aplikasi, bukan cuma auth.
 *
 * Jangan tambahkan import ke file ini.
 */

export const GUEST_COOKIE = "bfai_gid";
export const ADMIN_COOKIE = "bfai_admin";

const GUEST_MAX_AGE = 60 * 60 * 24 * 365; // 1 tahun
export const ADMIN_MAX_AGE = 60 * 60 * 12; // 12 jam

export const guestCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  path: "/",
  maxAge: GUEST_MAX_AGE,
  secure: process.env.NODE_ENV === "production",
} as const;

export const adminCookieOptions = {
  ...guestCookieOptions,
  maxAge: ADMIN_MAX_AGE,
} as const;

/**
 * 8 hex = 4,3 miliar kemungkinan. Pada skala portfolio (ribuan pengunjung),
 * peluang dua tamu mendapat ID sama ada di orde 1e-5 — cukup kecil untuk
 * memakai ID ini langsung sebagai username, tanpa kolom pemetaan terpisah.
 */
export function newGuestId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function guestUsername(guestId: string): string {
  return `guest_${guestId}`;
}
