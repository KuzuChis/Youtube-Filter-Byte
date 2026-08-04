import type { Metadata } from "next";

import { CheckTextForm } from "@/components/admin/check-text-form";
import { requireAdminPage } from "@/lib/guards";

export const metadata: Metadata = { title: "Check Text · Byte Filter AI" };

/**
 * Uji teks apa pun tanpa menyimpannya — `render_check_text()` di `pages.py:309`.
 *
 * Route handler-nya (`POST /api/admin/check-text`) sengaja tidak menulis ke
 * database: admin yang sedang mencoba-coba tidak boleh mengotori angka risiko
 * user maupun riwayat komentar.
 */
export default async function CheckTextPage() {
  await requireAdminPage();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-medium tracking-tight">
          Check Text Spams (Admin Tools)
        </h1>
        <p className="mt-1 text-sm text-muted">
          Masukkan teks untuk memeriksa apakah mengandung unsur promosi judi
          online. Hasilnya tidak disimpan.
        </p>
      </div>

      <CheckTextForm />
    </div>
  );
}
