/**
 * Proxy — di Next.js 16 ini menggantikan `middleware.ts`.
 *
 * Tugasnya cuma satu: memastikan setiap pengunjung punya cookie identitas tamu.
 *
 * Sengaja TIDAK menyentuh database. Dokumentasi Next 16 menyatakan proxy
 * "is not intended for slow data fetching" dan tidak boleh dijadikan solusi
 * manajemen sesi yang utuh. Jadi di sini hanya nilai acak yang dipasang;
 * baris `users`-nya dibuat belakangan oleh route handler saat pengunjung
 * benar-benar mengirim komentar.
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Impor dari session-cookies, BUKAN dari session.ts — modul itu memuat `jose`,
// yang gagal di-resolve saat ikut terbundel ke proxy.
import { GUEST_COOKIE, guestCookieOptions, newGuestId } from "@/lib/session-cookies";

export function proxy(request: NextRequest) {
  const response = NextResponse.next();

  if (!request.cookies.get(GUEST_COOKIE)) {
    response.cookies.set(GUEST_COOKIE, newGuestId(), guestCookieOptions);
  }

  return response;
}

export const config = {
  // Lewati aset statis dan berkas gambar — tidak ada gunanya memasang cookie
  // pada permintaan favicon.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
