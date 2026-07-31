import { CLEANUP_MAX_AGE_DAYS, cleanupDemoData } from "@/db/queries";
import { isCronAuthorized, jsonError } from "@/lib/api";

/**
 * Pembersih harian, dipanggil Vercel Cron (jadwalnya di vercel.json).
 *
 * Aplikasi publik yang siapa saja bisa berkomentar akan penuh sampah dalam
 * hitungan minggu, dan yang melihatnya adalah recruiter. Komentar pengunjung
 * berumur lebih dari tiga hari dihapus beserta tamu yang tak lagi punya
 * komentar; data seed tidak pernah tersentuh.
 *
 * GET, bukan POST, karena Vercel Cron memang mengirim GET.
 */
export async function GET(request: Request) {
  const authorized = isCronAuthorized(
    request.headers.get("authorization"),
    process.env.CRON_SECRET,
  );
  if (!authorized) {
    return jsonError("Tidak diizinkan.", 401);
  }

  const result = await cleanupDemoData();

  return Response.json({
    ok: true,
    maxAgeDays: CLEANUP_MAX_AGE_DAYS,
    ...result,
  });
}
