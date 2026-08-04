import { AdminNav } from "@/components/admin/admin-nav";
import { SiteHeader } from "@/components/site-header";
import { requireAdminPage } from "@/lib/guards";

/**
 * Shell admin: penjagaan, sidebar, dan lebar isi.
 *
 * Route group `(panel)` ada supaya `/admin/login` bisa tinggal di bawah
 * `/admin/` tanpa ikut dijaga di sini. Nama grupnya tidak muncul di URL.
 *
 * Penjagaan di layout mengurus pengalihannya, tapi **bukan** satu-satunya:
 * setiap page memanggil `requireAdminPage()` sendiri. Alasannya di §3 spec
 * tahap 10 — apakah `redirect()` di layout menghentikan page anaknya sebelum
 * query-nya jalan adalah perilaku framework yang belum kami buktikan, dan
 * kebocoran data admin bukan hal yang layak digantungkan pada asumsi.
 */
export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdminPage();

  return (
    <>
      <SiteHeader />
      <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-6 px-4 py-6 sm:px-6 md:flex-row">
        <AdminNav username={admin.username} />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </>
  );
}
