import type { Metadata } from "next";

import { UserRiskTable } from "@/components/admin/user-risk-table";
import { userRiskRows } from "@/db/queries";
import { requireAdminPage } from "@/lib/guards";

export const metadata: Metadata = { title: "Manage User · Byte Filter AI" };

/**
 * Analisis risiko user — `render_user_management()` di `pages.py:214`.
 *
 * `userRiskRows()` memakai `innerJoin` ke `comments`, jadi hanya user yang
 * pernah berkomentar yang punya baris di sini. Dua akibat yang perlu diketahui
 * sebelum seseorang mengira ada baris yang hilang:
 *
 *  - akun admin belum pernah berkomentar, sehingga ia tidak muncul. Aturan
 *    penolakan hapus untuk admin tetap ada di server — route DELETE menerima id
 *    apa pun, dan tidak boleh bergantung pada tabel mana yang menampilkannya.
 *  - tamu yang hanya membaca tidak punya baris `users` sama sekali (dibuat
 *    malas), jadi tidak ada yang perlu disaring.
 *
 * Streamlit menyaring admin secara eksplisit (`pages.py:225`); di sini
 * penyaringan itu tidak ditulis karena `innerJoin` sudah menghasilkan efek yang
 * sama tanpa aturan tambahan.
 */
export default async function ManageUserPage() {
  await requireAdminPage();
  const users = await userRiskRows();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-medium tracking-tight">
          Manage User Risk Analysis
        </h1>
        <p className="mt-1 text-sm text-muted">
          Risiko dihitung dari riwayat komentar: berapa yang disaring dibanding
          berapa yang ditulis. Klik username untuk melihat riwayatnya.
        </p>
      </div>

      {users.length === 0 ? (
        <p className="rounded-xl border border-line px-4 py-3 text-sm text-muted">
          Belum ada user yang pernah berkomentar. Jalankan{" "}
          <code className="font-mono">npm run db:seed:comments</code> untuk
          mengisi konten demo.
        </p>
      ) : (
        <UserRiskTable users={users} />
      )}
    </div>
  );
}
