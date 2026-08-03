/**
 * Klien untuk layanan inferensi (services/ml), **jalur server saja**.
 *
 * Batas pemakaiannya menyempit sejak sesi keempat, dan ini penting: `predict()`
 * di bawah memanggil Space tanpa `X-IP-Token`, sehingga kuota yang terpotong
 * adalah kuota **Space** — satu jatah untuk seluruh dunia. Itu dapat diterima
 * untuk pemakaian sesekali oleh satu orang, tidak untuk pengunjung.
 *
 * Boleh dipakai:  admin Check Text, skrip seed (tahap 11).
 * Jangan dipakai: jalur komentar pengunjung. Composer memanggil API Gradio
 *                 langsung dari browser supaya tiap pengunjung membawa jatahnya
 *                 sendiri, lalu melaporkan hasilnya ke POST /api/comments.
 *                 Alasan lengkapnya di HANDOFF §1.
 *
 * `checkHealth()` tidak punya batasan itu — ia tidak menyentuh GPU sama sekali,
 * dan memang dipakai banner cold start lewat GET /api/ml/health.
 *
 * ML_SERVICE_URL tetap tidak pernah sampai ke browser. Di produksi ia **harus
 * berakhiran `/api`**: di Space, Gradio yang memegang root dan FastAPI ini
 * dipasang sebagai sub-aplikasi di sana.
 */

export interface MlHealth {
  status: string;
  model_loaded: boolean;
  model_id: string;
  hf_repo: string;
  device: string;
  max_input_bytes: number;
  load_error: string | null;
}

export interface MlPrediction {
  label: "judi" | "aman";
  confidence: number;
  latency_ms: number;
  model_id: string;
  raw: string;
}

/** Model sedang dimuat (HF Space baru bangun) atau gagal dimuat. */
export class MlUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MlUnavailableError";
  }
}

/** Teks ditolak layanan ML — kosong atau melebihi 512 byte. */
export class MlRejectedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MlRejectedError";
  }
}

function baseUrl(): string {
  const url = process.env.ML_SERVICE_URL;
  if (!url) {
    throw new Error("ML_SERVICE_URL belum di-set. Lihat .env.example.");
  }
  return url.replace(/\/$/, "");
}

function headers(): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (process.env.ML_API_KEY) {
    h["X-API-Key"] = process.env.ML_API_KEY;
  }
  return h;
}

/**
 * Cek kesiapan model. Timeout-nya pendek: halaman memakai ini untuk memutuskan
 * apakah menampilkan banner cold start, jadi ia tidak boleh ikut menggantung.
 */
export async function checkHealth(timeoutMs = 5_000): Promise<MlHealth | null> {
  try {
    const res = await fetch(`${baseUrl()}/health`, {
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as MlHealth;
  } catch {
    // Space tidur, jaringan putus, atau timeout — perlakukan sama:
    // tidak diketahui, biar pemanggil menampilkan banner.
    return null;
  }
}

/**
 * Jalankan inferensi.
 *
 * Timeout-nya longgar karena inferensi CPU pada HF Spaces gratis bisa 1–2 detik,
 * dan request pertama setelah Space bangun bisa jauh lebih lama.
 */
export async function predict(
  text: string,
  timeoutMs = 30_000,
): Promise<MlPrediction> {
  let res: Response;
  try {
    res = await fetch(`${baseUrl()}/predict`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
  } catch {
    throw new MlUnavailableError(
      "Layanan AI tidak dapat dihubungi. Mungkin sedang bangun dari tidur — coba lagi sebentar.",
    );
  }

  if (res.status === 400) {
    const body = await res.json().catch(() => ({ detail: "Teks ditolak." }));
    throw new MlRejectedError(body.detail ?? "Teks ditolak.");
  }

  if (res.status === 503) {
    const body = await res.json().catch(() => ({ detail: "Model sedang dimuat." }));
    throw new MlUnavailableError(body.detail ?? "Model sedang dimuat.");
  }

  if (!res.ok) {
    throw new MlUnavailableError(`Layanan AI merespons ${res.status}.`);
  }

  return (await res.json()) as MlPrediction;
}

/** true = aman (tampil publik), false = terdeteksi judi (disaring). */
export function labelToIsSafe(label: string): boolean {
  return label.trim().toLowerCase() !== "judi";
}
