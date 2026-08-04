"use client";

import { Loader2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { bacaJson, pesanGalatServer } from "@/lib/fetch-json";
import { MAX_INPUT_BYTES, byteLength, validateComment } from "@/lib/validation";

/**
 * Contoh siap-tempel. Sama seperti di composer tahap 9, **kapitalisasinya bukan
 * kebetulan dan tidak boleh dirapikan** — merapikannya menghapus separuh makna
 * daftar ini.
 */
const CONTOH = [
  { label: "Penyamaran karakter", teks: "sl0t g4c0r m4xwin depo 10rb" },
  { label: "Sensor bintang", teks: "j*d*l online gampang menang, daftar sekarang" },
  {
    label: "Spam biasa",
    teks: "main di gacor188 depo 10rb langsung wd jutaan link di bio",
  },
  {
    label: "Salah tuduh",
    teks: "terima kasih sudah mengedukasi soal bahaya judol",
  },
  {
    label: "Komentar wajar",
    teks: "Bagian menit 4:20 tolong dibahas lebih detail dong",
  },
];

interface Hasil {
  text: string;
  label: string;
  isSafe: boolean;
  confidence: number;
  latencyMs: number;
  modelId: string;
}

/**
 * Check Text — `render_check_text()` di `pages.py:309`.
 *
 * **Satu-satunya tempat di aplikasi yang sengaja memotong kuota Space.** Jalur
 * ini lewat `lib/ml.ts` di server, tanpa `X-IP-Token`, jadi yang terpotong
 * adalah jatah Space — satu jatah untuk seluruh dunia, bukan jatah pengunjung.
 *
 * Karena itu **chip mengisi textarea tanpa mengirim otomatis**, aturan yang
 * sama seperti composer tahap 9. Lima klik yang menembak langsung menghabiskan
 * jatah Space, dan halaman ini akan mati untuk semua orang sesudahnya.
 *
 * Tidak ada pengulangan otomatis sama sekali (aturan 3 §9.0): tombol Check Text
 * itu sendiri yang menjadi tombol coba lagi, manual dan sekali tekan.
 */
export function CheckTextForm() {
  const [teks, setTeks] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  const byte = byteLength(teks);
  const terlaluPanjang = byte > MAX_INPUT_BYTES;

  async function periksa() {
    if (sibuk) return;

    // Validasi di klien lebih dulu. Aturannya kembar dengan validate_text() di
    // services/ml/predictor.py; server tetap penentu akhir.
    const sah = validateComment(teks);
    if (!sah.ok) {
      setGalat(sah.error);
      toast.error(sah.error);
      return;
    }

    setSibuk(true);
    setGalat(null);
    try {
      const res = await fetch("/api/admin/check-text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: sah.text }),
      });

      const data = await bacaJson(res);
      if (!res.ok) {
        // Pesan server diteruskan apa adanya — termasuk kalimat kuota HF
        // ("Space app has reached its GPU limit."), yang justru bagian paling
        // perlu terbaca. Aturan 1 & 4 §9.0.
        const pesan = pesanGalatServer(data, res.status);
        setGalat(pesan);
        setHasil(null);
        toast.error(pesan);
        return;
      }

      setHasil(data as Hasil);
    } catch (error) {
      const pesan =
        error instanceof Error ? error.message : "Gagal menghubungi server.";
      setGalat(pesan);
      setHasil(null);
      toast.error(pesan);
    } finally {
      setSibuk(false);
    }
  }

  return (
    <div>
      <textarea
        ref={areaRef}
        value={teks}
        onChange={(e) => setTeks(e.target.value)}
        disabled={sibuk}
        rows={5}
        placeholder="Masukkan teks untuk diperiksa…"
        className="w-full resize-y rounded-xl border border-line bg-surface px-3 py-2.5 text-sm outline-none placeholder:text-muted focus:border-accent disabled:opacity-60"
      />

      <div className="mt-2 flex flex-wrap items-center gap-2">
        {CONTOH.map((contoh) => (
          <button
            key={contoh.teks}
            type="button"
            disabled={sibuk}
            onClick={() => {
              setTeks(contoh.teks);
              areaRef.current?.focus();
            }}
            title={contoh.teks}
            className="rounded-full border border-line px-2.5 py-1 text-xs text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {contoh.label}
          </button>
        ))}

        <span
          className={`ml-auto font-mono text-xs ${terlaluPanjang ? "text-danger" : "text-muted"}`}
        >
          {byte}/{MAX_INPUT_BYTES} byte
        </span>

        <button
          type="button"
          onClick={periksa}
          disabled={sibuk || teks.trim().length === 0 || terlaluPanjang}
          className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-1.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {sibuk ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          Check Text
        </button>
      </div>

      <p className="mt-2 text-xs text-muted" role="status">
        {sibuk
          ? "Memeriksa dengan ByT5…"
          : "Chip contoh mengisi kotak di atas — pengiriman tetap di tanganmu. Halaman ini memakai jatah GPU Space, bukan jatah pengunjung."}
      </p>

      {galat ? (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          {galat}
        </p>
      ) : null}

      {hasil ? <KartuHasil hasil={hasil} /> : null}
    </div>
  );
}

/** Kartu hasil — bentuknya mengikuti `result-card-safe/judi` di `pages.py:313-330`. */
function KartuHasil({ hasil }: { hasil: Hasil }) {
  const judi = !hasil.isSafe;

  return (
    <div
      className={`mt-4 rounded-xl border px-4 py-5 text-center ${
        judi
          ? "border-danger-line bg-danger-soft"
          : "border-safe-line bg-safe-soft"
      }`}
    >
      <p className="text-2xl" aria-hidden>
        {judi ? "⚠" : "✓"}
      </p>
      <p className={`mt-1 text-lg font-medium ${judi ? "text-danger" : "text-safe"}`}>
        {judi ? "Terdeteksi promosi judi" : "Aman"}
      </p>
      <p className="mt-2 font-mono text-sm text-muted">
        {hasil.label} · {(hasil.confidence * 100).toFixed(2)}% · {hasil.latencyMs} ms
      </p>
      <p className="mt-1 text-xs text-muted">
        Model: <code className="font-mono">{hasil.modelId}</code> · tidak disimpan
        ke database
      </p>
    </div>
  );
}
