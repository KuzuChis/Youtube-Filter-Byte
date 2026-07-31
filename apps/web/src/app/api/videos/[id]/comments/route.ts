import { getVideo, listComments } from "@/db/queries";
import { jsonError, wantsReveal } from "@/lib/api";
import { serializeComments } from "@/lib/comments";

/**
 * Komentar sebuah video.
 *
 * `?reveal=true` menyalakan Moderator's View: teks komentar yang diblokir ikut
 * dikirim beserta skornya. Tanpa itu yang keluar hanya jumlahnya — lihat
 * alasannya di lib/comments.ts.
 *
 * Sengaja tidak menyentuh layanan ML sama sekali. Membaca komentar harus tetap
 * jalan meski Space-nya masih tidur.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const video = await getVideo(id);
  if (!video) {
    return jsonError(`Video '${id}' tidak ada.`, 404);
  }

  const reveal = wantsReveal(request.url);
  const rows = await listComments(id);
  const blocked = rows.filter((row) => !row.isSafe).length;

  return Response.json({
    videoId: id,
    reveal,
    // Dikirim terpisah karena berguna justru saat reveal mati: itulah angka di
    // balik baris "komentar disembunyikan oleh sistem moderasi".
    counts: { total: rows.length, visible: rows.length - blocked, blocked },
    comments: serializeComments(rows, reveal),
  });
}
