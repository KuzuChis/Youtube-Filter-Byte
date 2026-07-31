import { z } from "zod";

import {
  countCommentsSince,
  findUserByUsername,
  getVideo,
  insertComment,
} from "@/db/queries";
import { jsonError, readJson } from "@/lib/api";
import { getAdminUser, getGuestId, getOrCreateGuestUser } from "@/lib/auth";
import { serializeComment } from "@/lib/comments";
import { checkCommentRate, windowStart } from "@/lib/rate-limit";
import { guestUsername } from "@/lib/session-cookies";
import {
  MlRejectedError,
  MlUnavailableError,
  labelToIsSafe,
  predict,
} from "@/lib/ml";
import { validateComment } from "@/lib/validation";

const bodySchema = z.object({
  videoId: z.string().min(1),
  text: z.string(),
});

/**
 * Kirim komentar: moderasi dulu, simpan kemudian.
 *
 * Komentar yang terdeteksi judi **tetap disimpan** — kalau dibuang, admin
 * dashboard tidak punya apa pun untuk ditampilkan dan Moderator's View kosong.
 * Yang disaring adalah tampilannya, bukan penyimpanannya.
 */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return jsonError("Body harus berisi videoId dan text.", 400);
  }

  // Divalidasi ulang di server meski klien sudah melakukannya: yang dari
  // browser tidak bisa dipercaya, dan layanan ML akan menolak dengan 400 yang
  // pesannya kurang ramah.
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

  // Rate limit hanya untuk tamu, dan dicek sebelum inferensi. Tamu yang belum
  // punya baris `users` otomatis lolos — ia memang belum pernah berkomentar.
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

  let prediction;
  try {
    prediction = await predict(validation.text);
  } catch (error) {
    if (error instanceof MlRejectedError) {
      return jsonError(error.message, 400);
    }
    if (error instanceof MlUnavailableError) {
      return jsonError(error.message, 503);
    }
    throw error;
  }

  // Baru sekarang baris user tamu dibuat. Kalau inferensi gagal, tidak ada
  // user kosong yang tertinggal di database.
  const author = admin ?? (await getOrCreateGuestUser(guestId!));

  const isSafe = labelToIsSafe(prediction.label);
  const row = await insertComment({
    videoId: video.id,
    userId: author.id,
    author: author.username,
    text: validation.text,
    isSafe,
    confidence: prediction.confidence,
    latencyMs: prediction.latency_ms,
    modelId: prediction.model_id,
  });

  return Response.json(
    {
      // reveal=true tanpa syarat: ini komentar milik pengirimnya sendiri, dan
      // dia harus melihat mengapa komentarnya disaring.
      comment: serializeComment(row, true),
      blocked: !isSafe,
      message: isSafe
        ? null
        : "Komentar kamu disaring sistem moderasi karena terdeteksi promosi judi.",
    },
    { status: 201 },
  );
}
