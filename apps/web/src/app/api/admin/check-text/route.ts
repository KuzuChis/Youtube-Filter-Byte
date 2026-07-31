import { z } from "zod";

import { jsonError, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/guards";
import {
  MlRejectedError,
  MlUnavailableError,
  labelToIsSafe,
  predict,
} from "@/lib/ml";
import { validateComment } from "@/lib/validation";

const bodySchema = z.object({ text: z.string() });

/**
 * Uji teks apa pun tanpa menyimpannya.
 *
 * Tidak menulis ke database sama sekali — admin yang sedang mencoba-coba tidak
 * boleh mengotori angka di halaman Overview.
 */
export async function POST(request: Request) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const parsed = bodySchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return jsonError("Body harus berisi text.", 400);
  }

  const validation = validateComment(parsed.data.text);
  if (!validation.ok) {
    return jsonError(validation.error, 400);
  }

  try {
    const prediction = await predict(validation.text);
    return Response.json({
      text: validation.text,
      label: prediction.label,
      isSafe: labelToIsSafe(prediction.label),
      confidence: prediction.confidence,
      latencyMs: prediction.latency_ms,
      modelId: prediction.model_id,
    });
  } catch (error) {
    if (error instanceof MlRejectedError) {
      return jsonError(error.message, 400);
    }
    if (error instanceof MlUnavailableError) {
      return jsonError(error.message, 503);
    }
    throw error;
  }
}
