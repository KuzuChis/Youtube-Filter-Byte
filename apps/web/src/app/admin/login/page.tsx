import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/admin/login-form";
import { SiteHeader } from "@/components/site-header";
import { getAdminUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Masuk Admin · Byte Filter AI" };

/**
 * Login admin. Sengaja **di luar** route group `(panel)` supaya tidak ikut
 * dijaga layout-nya — kalau ia di dalam, penjagaan akan mengalihkan pengunjung
 * dari halaman login ke halaman login.
 */
export default async function AdminLoginPage() {
  // Yang sudah masuk tidak perlu melihat form ini lagi.
  if (await getAdminUser()) redirect("/admin");

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-sm px-4 py-16">
        <h1 className="text-xl font-medium tracking-tight">Masuk sebagai admin</h1>
        <p className="mt-1 mb-6 text-sm text-muted">
          Sisi moderator: evaluasi model, risiko user, dan uji teks.
        </p>
        <LoginForm />
      </main>
    </>
  );
}
