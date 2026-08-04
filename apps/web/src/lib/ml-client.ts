/**
 * Klien inferensi untuk **browser pengunjung**.
 *
 * Sengaja bernama beda dari lib/ml.ts, dan bedanya bukan gaya penulisan:
 * keduanya memotong kuota yang berbeda dan tidak boleh tertukar.
 *
 *   lib/ml.ts        dipanggil server. Tanpa X-IP-Token, jadi yang terpotong
 *                    kuota **Space** — satu jatah untuk seluruh dunia.
 *                    Boleh untuk admin Check Text dan skrip seed.
 *   lib/ml-client.ts dipanggil browser. HF menyisipkan X-IP-Token berdasarkan
 *                    pemanggilnya, sehingga tiap pengunjung membawa jatahnya
 *                    sendiri. Inilah satu-satunya yang membuat demo publik ini
 *                    masuk akal. Alasan lengkapnya di HANDOFF §1.
 *
 * Kenapa `@gradio/client`, bukan `fetch` ke `/gradio_api/call/predict`
 * -------------------------------------------------------------------
 * Endpoint `call` **membuang isi galat**: yang sampai hanya `event: error`
 * dengan `data: null` — sudah terbukti di Space, kegagalan kuota tampil sebagai
 * null. `@gradio/client` lewat `/queue/data` dan membawa pesannya utuh. Justru
 * pesan kuota itulah yang paling perlu terbaca pengunjung, jadi tanpa ini
 * aturan 1, 2, dan 4 di HANDOFF §9.0 mustahil dipenuhi.
 *
 * Modul ini **tidak pernah melempar**. Semua jalur berakhir di
 * `{ ok: false, galat }` yang sudah diklasifikasi, termasuk galat yang tak
 * terduga sekali pun — itulah cara aturan 2 ("tidak boleh ada galat yang tidak
 * muncul di toast") dijaga di titik masuknya, bukan diserahkan ke tiap
 * pemanggil untuk diingat sendiri.
 */

import { Client } from "@gradio/client";

import { klasifikasiGalatMl, type GalatMl } from "./ml-errors";

/** Dikunci di services/ml/app.py lewat `gr.api(..., api_name="predict")`. */
const ENDPOINT = "/predict";

/** Nama argumennya juga bagian dari kontrak — `def prediksi(teks: str)`. */
const NAMA_ARGUMEN = "teks";

/** Bentuk yang dikirim ke POST /api/comments sebagai field `prediction`. */
export interface LaporanInferensi {
  label: "judi" | "aman";
  confidence: number;
  latencyMs: number;
  modelId: string | null;
}

export type HasilInferensi =
  | { ok: true; laporan: LaporanInferensi }
  | { ok: false; galat: GalatMl };

/** Bentuk mentah yang dikembalikan `prediksi()` di services/ml/app.py. */
interface JawabanSpace {
  label?: unknown;
  confidence?: unknown;
  latency_ms?: unknown;
  model_id?: unknown;
}

export function urlSpace(): string {
  // NEXT_PUBLIC_ karena nilainya memang harus sampai ke browser — di sinilah
  // seluruh rancangan kuota bergantung. Dibaca lewat properti utuh, bukan
  // destructuring, supaya Next bisa menggantinya saat build.
  const url = process.env.NEXT_PUBLIC_ML_SPACE_URL;
  if (!url) {
    throw new Error(
      "NEXT_PUBLIC_ML_SPACE_URL belum di-set. Lihat apps/web/.env.example.",
    );
  }
  return url.replace(/\/$/, "");
}

/**
 * Sambungan Gradio disimpan supaya config Space tidak diambil ulang tiap
 * pengiriman. Yang disimpan promise-nya, bukan hasilnya: dua pengiriman yang
 * beruntun cepat kalau tidak begitu akan membuka dua sambungan sekaligus.
 */
let sambungan: Promise<Client> | null = null;

function hubungi(): Promise<Client> {
  if (!sambungan) {
    sambungan = Client.connect(urlSpace()).catch((galat) => {
      // Sambungan gagal jangan sampai tersimpan — kalau tersimpan, Space yang
      // sudah bangun tetap dianggap mati selama halaman itu terbuka.
      sambungan = null;
      throw galat;
    });
  }
  return sambungan;
}

/**
 * Bentuk jawaban Space diperiksa di sini, bukan dipercaya begitu saja. Bukan
 * soal keamanan — server memeriksanya lagi di lib/prediction.ts — melainkan
 * supaya jawaban yang berubah bentuk muncul sebagai pesan yang bisa dibaca,
 * bukan sebagai `undefined` yang menjalar sampai ke database.
 */
function bacaJawaban(mentah: unknown): LaporanInferensi {
  const data = Array.isArray(mentah) ? mentah[0] : mentah;

  if (typeof data !== "object" || data === null) {
    throw new Error(
      `Layanan AI menjawab dengan bentuk yang tidak dikenali: ${JSON.stringify(mentah)}`,
    );
  }

  const jawaban = data as JawabanSpace;
  const label = typeof jawaban.label === "string" ? jawaban.label.trim().toLowerCase() : "";

  if (label !== "judi" && label !== "aman") {
    throw new Error(
      `Layanan AI menjawab label '${String(jawaban.label)}' yang tidak dikenali.`,
    );
  }

  if (typeof jawaban.confidence !== "number" || typeof jawaban.latency_ms !== "number") {
    throw new Error(
      "Layanan AI menjawab tanpa confidence atau latensi yang berupa angka.",
    );
  }

  return {
    label,
    confidence: jawaban.confidence,
    latencyMs: jawaban.latency_ms,
    modelId: typeof jawaban.model_id === "string" ? jawaban.model_id : null,
  };
}

/**
 * Jalankan satu inferensi di Space. Tidak pernah melempar; kegagalan apa pun
 * kembali sebagai `galat` yang sudah diklasifikasi dan siap di-toast.
 */
export async function jalankanInferensi(teks: string): Promise<HasilInferensi> {
  try {
    const client = await hubungi();
    const jawaban = await client.predict(ENDPOINT, { [NAMA_ARGUMEN]: teks });
    return { ok: true, laporan: bacaJawaban(jawaban.data) };
  } catch (galat) {
    return { ok: false, galat: klasifikasiGalatMl(galat) };
  }
}
