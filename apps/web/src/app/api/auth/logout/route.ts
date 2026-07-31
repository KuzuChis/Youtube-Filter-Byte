import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { ADMIN_COOKIE } from "@/lib/session";

export async function POST() {
  // Hanya sesi admin yang dihapus. Cookie tamu sengaja dipertahankan agar
  // riwayat komentar pengunjung tidak ikut hilang saat admin keluar.
  (await cookies()).delete(ADMIN_COOKIE);
  return NextResponse.json({ ok: true });
}
