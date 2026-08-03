/**
 * Memeriksa hasil inferensi yang dilaporkan browser.
 *
 * Kenapa modul ini ada
 * --------------------
 * Sejak layanan ML pindah ke ZeroGPU, **browser pengunjung** yang memanggil
 * model, bukan server. Alasannya kuota: penjadwal ZeroGPU menentukan jatah
 * siapa yang dipotong dari header `X-IP-Token` milik event Gradio, dan header
 * itu hanya ada kalau pemanggilnya browser. Kalau server yang memanggil,
 * seluruh pengunjung dunia berbagi satu jatah Space.
 *
 * Konsekuensinya browser pula yang melaporkan labelnya sendiri ke sini — dan
 * itu bisa dipalsukan. Trade-off tersebut **disengaja dan sudah dicatat**
 * (HANDOFF §1): dampaknya kosmetik, satu baris salah di database demo.
 *
 * Yang TIDAK ikut disepakati adalah menerima nilai yang mustahil. Label palsu
 * hanya salah menandai satu komentar; `confidence: 999` mencemari rata-rata di
 * halaman Overview admin, dan `modelId` karangan melanggar foreign key ke tabel
 * `models` — yaitu exception tak tertangani dan 500 tanpa isi yang bisa
 * di-toast, persis yang dilarang aturan 4 di HANDOFF §9.0.
 *
 * Jadi batasnya: kami percaya **penilaian** browser, bukan **bentuk** datanya.
 *
 * Modul ini sengaja tanpa impor apa pun, mengikuti api.ts dan comments.ts,
 * supaya bisa diuji tanpa menyalakan Postgres maupun layanan ML.
 */

/**
 * Latensi di atas ini bukan pengukuran, melainkan karangan. Angkanya diambil
 * dari plafon durasi function Vercel Hobby (300 detik): apa pun yang mengaku
 * lebih lama dari itu tidak mungkin selesai lewat jalur ini. Pembandingnya,
 * inferensi sungguhan di Space terukur 33–740 ms.
 */
export const MAX_LATENCY_MS = 300_000;

export interface TrustedPrediction {
  /** true = aman (tampil publik), false = terdeteksi judi (disaring). */
  isSafe: boolean;
  confidence: number;
  latencyMs: number;
  /** null bila model yang dilaporkan tidak dikenal server. */
  modelId: string | null;
}

export type ReportedPredictionResult =
  | { ok: true; value: TrustedPrediction }
  | { ok: false; error: string };

function invalid(error: string): ReportedPredictionResult {
  return { ok: false, error };
}

/**
 * `knownModelIds` datang dari tabel `models`. Model yang tidak ada di sana
 * dibuang menjadi null alih-alih menolak seluruh komentar: kegagalan mencocokkan
 * baris model tidak membatalkan fakta bahwa komentarnya sudah diperiksa.
 */
export function normalizeReportedPrediction(
  input: unknown,
  knownModelIds: readonly string[],
): ReportedPredictionResult {
  if (typeof input !== "object" || input === null) {
    return invalid(
      "Field 'prediction' harus berupa objek hasil inferensi { label, confidence, latencyMs, modelId }.",
    );
  }

  const raw = input as Record<string, unknown>;

  if (typeof raw.label !== "string") {
    return invalid("Field 'prediction.label' harus berupa string 'judi' atau 'aman'.");
  }

  // Sengaja lebih ketat daripada labelToIsSafe() di lib/ml.ts. Sikap "apa pun
  // selain judi berarti aman" benar untuk keluaran model kita sendiri, tapi
  // untuk nilai dari browser ia mengubah salah ketik menjadi komentar aman
  // tanpa suara.
  const label = raw.label.trim().toLowerCase();
  if (label !== "judi" && label !== "aman") {
    return invalid(
      `Nilai label '${raw.label}' tidak dikenal — hanya 'judi' atau 'aman'.`,
    );
  }

  const confidence = raw.confidence;
  if (typeof confidence !== "number" || !Number.isFinite(confidence)) {
    return invalid("Field 'prediction.confidence' harus berupa angka.");
  }
  if (confidence < 0 || confidence > 1) {
    return invalid(
      `Nilai confidence ${confidence} di luar rentang 0–1.`,
    );
  }

  const latency = raw.latencyMs;
  if (typeof latency !== "number" || !Number.isFinite(latency)) {
    return invalid("Field 'prediction.latencyMs' harus berupa angka latensi dalam milidetik.");
  }
  if (latency < 0 || latency > MAX_LATENCY_MS) {
    return invalid(
      `Nilai latensi ${latency} ms di luar rentang wajar (0–${MAX_LATENCY_MS} ms).`,
    );
  }

  const modelId =
    typeof raw.modelId === "string" && knownModelIds.includes(raw.modelId)
      ? raw.modelId
      : null;

  return {
    ok: true,
    value: {
      isSafe: label !== "judi",
      confidence,
      // Kolomnya integer di Postgres; dibulatkan di sini supaya tidak
      // bergantung pada perilaku driver.
      latencyMs: Math.round(latency),
      modelId,
    },
  };
}
