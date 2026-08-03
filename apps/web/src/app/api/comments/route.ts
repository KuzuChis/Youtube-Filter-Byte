import { z } from "zod";

import {
  countCommentsSince,
  findUserByUsername,
  getVideo,
  insertComment,
  knownModelIds,
} from "@/db/queries";
import { jsonError, readJson } from "@/lib/api";
import { getAdminUser, getGuestId, getOrCreateGuestUser } from "@/lib/auth";
import { serializeComment } from "@/lib/comments";
import { normalizeReportedPrediction } from "@/lib/prediction";
import { checkCommentRate, windowStart } from "@/lib/rate-limit";
import { guestUsername } from "@/lib/session-cookies";
import { validateComment } from "@/lib/validation";

const bodySchema = z.object({
  videoId: z.string().min(1),
  text: z.string(),
  /** Diperiksa normalizeReportedPrediction(), bukan zod — pesannya lebih spesifik. */
  prediction: z.unknown(),
});

/**
 * Kirim komentar: simpan hasil moderasi yang sudah dijalankan browser.
 *
 * Kenapa inferensinya tidak di sini
 * ---------------------------------
 * Sampai sesi keempat route ini memanggil layanan ML sendiri. Bentuk itu
 * **dibuang dengan sengaja**, bukan karena rapi-rapi: kuota ZeroGPU dipotong
 * dari pemanggil, dan pemanggil dari server selalu satu identitas tak
 * terautentikasi. Artinya seluruh pengunjung dunia berbagi satu jatah Space,
 * yang justru keruntuhan yang seluruh rancangan ZeroGPU dibuat untuk
 * menghindarinya (HANDOFF §1).
 *
 * Jadi browser yang memanggil API Gradio, lalu melaporkan hasilnya ke sini.
 * Laporan itu bisa dipalsukan — trade-off yang disengaja dan tercatat — tapi
 * bentuknya tetap diperiksa; lihat lib/prediction.ts.
 *
 * Yang tidak berubah: komentar yang terdeteksi judi **tetap disimpan**. Kalau
 * dibuang, admin dashboard tidak punya apa pun untuk ditampilkan dan
 * Moderator's View kosong. Yang disaring adalah tampilannya, bukan
 * penyimpanannya.
 */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return jsonError("Body harus berisi videoId, text, dan prediction.", 400);
  }

  // Divalidasi ulang di server meski klien sudah melakukannya: yang dari
  // browser tidak bisa dipercaya, dan teks yang melebihi batas tidak mungkin
  // benar-benar sudah diperiksa model.
  const validation = validateComment(parsed.data.text);
  if (!validation.ok) {
    return jsonError(validation.error, 400);
  }

  const video = await getVideo(parsed.data.videoId);
  if (!video) {
    return jsonError(`Video '${parsed.data.videoId}' tidak ada.`, 404);
  }

  const admin = await getAdminUser();
  const guestId = admin ? null : await getGuestId();
  if (!admin && !guestId) {
    // Cookie tamu dipasang proxy pada request pertama. Sampai di sini artinya
    // cookie dimatikan atau permintaan datang tanpa melewati proxy.
    return jsonError("Identitas pengunjung belum siap. Muat ulang halaman.", 401);
  }

  // Rate limit hanya untuk tamu. Composer sudah menanyakannya lebih dulu lewat
  // GET /api/comments/quota supaya jatah ZeroGPU tidak terbakar percuma, tapi
  // penentu akhirnya tetap di sini — preflight itu kenyamanan, bukan pengaman.
  // Tamu yang belum punya baris `users` otomatis lolos: ia memang belum pernah
  // berkomentar.
  if (!admin) {
    const existing = await findUserByUsername(guestUsername(guestId!));
    if (existing) {
      const recent = await countCommentsSince(existing.id, windowStart());
      const rate = checkCommentRate(recent);
      if (!rate.allowed) {
        return jsonError(rate.error, 429);
      }
    }
  }

  const reported = normalizeReportedPrediction(
    parsed.data.prediction,
    await knownModelIds(),
  );
  if (!reported.ok) {
    return jsonError(reported.error, 400);
  }

  // Baru sekarang baris user tamu dibuat. Kalau laporannya ditolak di atas,
  // tidak ada user kosong yang tertinggal di database.
  const author = admin ?? (await getOrCreateGuestUser(guestId!));

  const row = await insertComment({
    videoId: video.id,
    userId: author.id,
    author: author.username,
    text: validation.text,
    isSafe: reported.value.isSafe,
    confidence: reported.value.confidence,
    latencyMs: reported.value.latencyMs,
    modelId: reported.value.modelId,
  });

  return Response.json(
    {
      // reveal=true tanpa syarat: ini komentar milik pengirimnya sendiri, dan
      // dia harus melihat mengapa komentarnya disaring.
      comment: serializeComment(row, true),
      blocked: !reported.value.isSafe,
      message: reported.value.isSafe
        ? null
        : "Komentar kamu disaring sistem moderasi karena terdeteksi promosi judi.",
    },
    { status: 201 },
  );
}
