/**
 * Sesi admin — JWT bertanda tangan.
 *
 * Memuat `jose`, jadi modul ini **tidak boleh** diimpor dari proxy.ts.
 * Bagian yang aman untuk proxy ada di session-cookies.ts.
 *
 * Dua cookie dengan tugas terpisah:
 *
 * - `bfai_gid` — identitas tamu. Nilai acak opaque yang dipasang proxy tanpa
 *   menyentuh database. Tidak ditandatangani karena tidak memberi hak apa pun:
 *   memalsukannya hanya berarti menjadi tamu lain.
 *
 * - `bfai_admin` — sesi admin. Ditandatangani, karena inilah yang menentukan
 *   akses ke dashboard dan operasi hapus.
 */

import { SignJWT, jwtVerify } from "jose";

import { ADMIN_MAX_AGE } from "./session-cookies";

export {
  ADMIN_COOKIE,
  GUEST_COOKIE,
  adminCookieOptions,
  guestCookieOptions,
  guestUsername,
  newGuestId,
} from "./session-cookies";

function secret(): Uint8Array {
  const value = process.env.SESSION_SECRET;
  if (!value) {
    throw new Error(
      "SESSION_SECRET belum di-set. Bangkitkan dengan: " +
        'node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"',
    );
  }
  return new TextEncoder().encode(value);
}

export interface AdminClaims {
  username: string;
}

export async function signAdminSession(username: string): Promise<string> {
  return new SignJWT({ username })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${ADMIN_MAX_AGE}s`)
    .sign(secret());
}

/** null untuk token apa pun yang tidak sah — kedaluwarsa, palsu, atau rusak. */
export async function verifyAdminSession(
  token: string | undefined,
): Promise<AdminClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return typeof payload.username === "string"
      ? { username: payload.username }
      : null;
  } catch {
    return null;
  }
}
