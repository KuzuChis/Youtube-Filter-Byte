import { deleteUserById } from "@/db/queries";
import { jsonError } from "@/lib/api";
import { requireAdmin } from "@/lib/guards";

/**
 * Menghapus satu user beserta komentarnya.
 *
 * Aturan penolakannya ada di `lib/user-delete.ts` dan diterapkan
 * `deleteUserById()` — bukan di sini, dan bukan hanya di UI. Tombol yang mati
 * di halaman Manage User bukan pengaman: route ini menerima id apa pun dari
 * siapa pun yang sudah login, dan kredensial admin memang dipajang di form
 * login supaya pengunjung portfolio bisa masuk.
 */
export async function DELETE(
  _request: Request,
  // params adalah Promise di Next.js 16 — lihat HANDOFF §5.3.
  { params }: { params: Promise<{ id: string }> },
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const userId = Number(id);
  // Number("") adalah 0 dan Number("3abc") adalah NaN; keduanya bukan id.
  if (!Number.isInteger(userId) || userId <= 0) {
    return jsonError("Id user tidak sah.", 400);
  }

  const result = await deleteUserById(userId);
  if (!result.ok) {
    return jsonError(result.message, result.status);
  }

  return Response.json({
    deleted: true,
    deletedComments: result.deletedComments,
  });
}
