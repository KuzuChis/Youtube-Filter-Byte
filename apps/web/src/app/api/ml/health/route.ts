import { checkHealth } from "@/lib/ml";

/**
 * Status layanan inferensi untuk banner cold start.
 *
 * Selalu 200, bahkan saat layanannya mati. Halaman mem-poll endpoint ini tiap
 * beberapa detik; membalas 5xx hanya akan memenuhi console browser dengan
 * error merah padahal keadaannya sudah diketahui dan sedang ditangani.
 */
export async function GET() {
  const health = await checkHealth();

  if (!health) {
    return Response.json({
      available: false,
      modelLoaded: false,
      message:
        "Layanan AI belum bisa dihubungi. Kemungkinan sedang bangun dari tidur.",
    });
  }

  return Response.json({
    available: true,
    modelLoaded: health.model_loaded,
    modelId: health.model_id,
    device: health.device,
    maxInputBytes: health.max_input_bytes,
    loadError: health.load_error,
    message: health.model_loaded
      ? null
      : "Membangunkan model AI… biasanya butuh ±40 detik.",
  });
}
