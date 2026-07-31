import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

import { db } from "@/db";
import { users } from "@/db/schema";
import { verifyPassword } from "@/lib/auth";
import { ADMIN_COOKIE, adminCookieOptions, signAdminSession } from "@/lib/session";

const bodySchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Username dan password harus diisi." },
      { status: 400 },
    );
  }

  const { username, password } = parsed.data;

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.username, username))
    .limit(1);

  // Pesan yang sama untuk user tidak ada maupun password salah, supaya tidak
  // bisa dipakai menebak username mana yang terdaftar. Versi Streamlit
  // membedakan keduanya ("Username tidak ditemukan" vs "Password salah").
  const invalid = NextResponse.json(
    { error: "Username atau password salah." },
    { status: 401 },
  );

  if (!user || user.role !== "admin") return invalid;
  if (!(await verifyPassword(password, user.passwordHash))) return invalid;

  const token = await signAdminSession(user.username);
  (await cookies()).set(ADMIN_COOKIE, token, adminCookieOptions);

  return NextResponse.json({ username: user.username, role: user.role });
}
