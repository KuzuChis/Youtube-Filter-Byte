import { countCommentsSince, findUserByUsername } from "@/db/queries";
import { jsonError } from "@/lib/api";
import { getAdminUser, getGuestId } from "@/lib/auth";
import { checkCommentRate, quotaStatus, windowStart } from "@/lib/rate-limit";
import { guestUsername } from "@/lib/session-cookies";

/**
 * Sisa jatah komentar pengunjung — preflight untuk composer.
 *
 * Ada karena urutannya terbalik sejak browser yang menjalankan inferensi.
 * Dulu server memeriksa jatah lebih dulu, baru memanggil model. Sekarang model
 * dipanggil browser duluan, sehingga tamu yang sudah kena batas akan membakar
 * satu run ZeroGPU — dari jatah anonim yang cuma ±5 sehari — hanya untuk
 * menerima 429 sesudahnya. Composer memanggil endpoint ini sebelum menyentuh
 * Space.
 *
 * Dipanggil saat pengunjung hendak mengirim, **bukan** di-poll: satu query
 * terindeks memang murah, tapi Neon menghitung waktu compute dan polling
 * apa pun yang menyentuh database akan menahannya tetap bangun.
 */
export async function GET() {
  const admin = await getAdminUser();
  if (admin) {
    // Admin tidak dibatasi — sama seperti di POST /api/comments.
    return Response.json({
      limited: false,
      limit: null,
      used: 0,
      remaining: null,
      allowed: true,
      error: null,
    });
  }

  const guestId = await getGuestId();
  if (!guestId) {
    return jsonError("Identitas pengunjung belum siap. Muat ulang halaman.", 401);
  }

  // Tamu yang belum pernah berkomentar belum punya baris `users` — pembuatannya
  // malas, dan endpoint ini tidak boleh memicunya. Membaca jatah tidak
  // seharusnya meninggalkan jejak.
  const existing = await findUserByUsername(guestUsername(guestId));
  const used = existing
    ? await countCommentsSince(existing.id, windowStart())
    : 0;

  const status = quotaStatus(used);
  const rate = checkCommentRate(used);

  return Response.json({
    limited: true,
    ...status,
    // Pesan yang sama persis dengan yang akan dikirim POST kalau tetap
    // dipaksakan, supaya pengunjung tidak membaca dua kalimat berbeda untuk
    // satu keadaan yang sama.
    error: rate.allowed ? null : rate.error,
  });
}
