"use client";

import { Loader2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { useStatusMl } from "@/components/ml/ml-status";
import type { SerializedComment } from "@/lib/comments";
import { jalankanInferensi } from "@/lib/ml-client";
import { MAX_INPUT_BYTES, byteLength, validateComment } from "@/lib/validation";

/**
 * Contoh siap-tempel.
 *
 * Kapitalisasinya **bukan kebetulan dan tidak boleh dirapikan.** Model ini
 * memakai jalan pintas: satu huruf kapital di awal kalimat bisa membalik
 * keputusannya untuk teks apa pun (HANDOFF §6). Tiga contoh pertama huruf kecil
 * supaya benar-benar tertangkap sebagai judi; yang keempat sengaja huruf kecil
 * justru untuk memperlihatkan salah tuduhnya, dan yang kelima berkapital supaya
 * lolos sebagaimana mestinya. Merapikan kapitalisasinya menghapus separuh
 * makna daftar ini.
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
  { label: "Komentar wajar", teks: "Bagian menit 4:20 tolong dibahas lebih detail dong" },
];

interface JawabanKirim {
  comment: SerializedComment;
  blocked: boolean;
  message: string | null;
}

/**
 * Kotak kirim komentar — jalur yang membuat seluruh demo ini ada artinya.
 *
 * Urutannya, dan urutan inilah yang menghemat jatah pengunjung:
 *
 *   1. validasi di klien   — aturannya satu dengan validate_text() di Python
 *   2. preflight kuota     — GET /api/comments/quota; kalau sudah habis, Space
 *                            tidak disentuh sama sekali
 *   3. panggil Space       — @gradio/client, dari browser, supaya kuota ZeroGPU
 *                            dihitung atas nama pengunjung ini
 *   4. simpan              — POST /api/comments membawa laporan inferensinya
 *
 * Teks di textarea **hanya dikosongkan setelah 201**. Setiap kegagalan
 * meninggalkan ketikannya utuh, sehingga tombol Kirim itu sendiri yang menjadi
 * tombol coba lagi — manual, sekali tekan, tanpa satu pun pengulangan otomatis
 * (aturan 3 di HANDOFF §9.0).
 */
export function CommentComposer({
  videoId,
  onTerkirim,
}: {
  videoId: string;
  onTerkirim: (komentar: SerializedComment, diblokir: boolean) => void;
}) {
  const [teks, setTeks] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [tahap, setTahap] = useState<string | null>(null);
  const [sisa, setSisa] = useState<number | null>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  const { bolehKirim } = useStatusMl();
  const byte = byteLength(teks);
  const terlaluPanjang = byte > MAX_INPUT_BYTES;

  async function kirim() {
    if (sibuk) return;

    // 1. Validasi di klien. Aturannya sengaja kembar dengan validate_text() di
    // services/ml/predictor.py; server tetap penentu akhir.
    const sah = validateComment(teks);
    if (!sah.ok) {
      toast.error(sah.error);
      return;
    }

    setSibuk(true);
    try {
      // 2. Preflight kuota. Tanpa ini, tamu yang sudah kena batas membakar satu
      // run ZeroGPU — dari jatah anonim yang cuma ±5 sehari — hanya untuk
      // menerima 429 sesudahnya.
      setTahap("Memeriksa jatah…");
      const jatah = await periksaJatah();
      if (!jatah.ok) {
        toast.error(jatah.error);
        return;
      }
      setSisa(jatah.sisa);

      // 3. Inferensi di browser pengunjung. jalankanInferensi() tidak pernah
      // melempar — kegagalannya selalu kembali sebagai pesan yang layak dibaca.
      setTahap("Memeriksa komentar dengan ByT5…");
      const hasil = await jalankanInferensi(sah.text);
      if (!hasil.ok) {
        toast.error(hasil.galat.pesan, {
          description: hasil.galat.bolehDicobaLagi
            ? "Teks kamu masih tersimpan di kotak. Tekan Kirim lagi untuk mencoba ulang."
            : undefined,
        });
        return;
      }

      // 4. Simpan. Laporannya diperiksa ulang di lib/prediction.ts — bentuknya,
      // bukan penilaiannya.
      setTahap("Menyimpan…");
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoId,
          text: sah.text,
          prediction: hasil.laporan,
        }),
      });

      const jawaban = await bacaJson(res);
      if (!res.ok) {
        // Pesan server diteruskan apa adanya: 400 laporan ditolak, 429 balapan
        // dengan preflight, 503 database bermasalah. Semuanya sudah berupa
        // kalimat yang bisa dibaca.
        toast.error(pesanGalatServer(jawaban, res.status));
        return;
      }

      const { comment, blocked, message } = jawaban as JawabanKirim;
      onTerkirim(comment, blocked);
      setTeks("");
      setSisa((sekarang) => (sekarang === null ? null : Math.max(0, sekarang - 1)));

      if (blocked) {
        toast.warning(message ?? "Komentar kamu disaring sistem moderasi.", {
          description:
            "Komentarmu tetap tampil untukmu beserta skornya, tapi pengunjung lain tidak melihatnya.",
        });
      } else {
        toast.success("Komentar terkirim.");
      }
    } catch (galat) {
      // Tidak ada catch yang menelan. Apa pun yang lolos sampai sini tetap
      // berakhir sebagai kalimat di layar (aturan 2 & 4 di HANDOFF §9.0).
      toast.error(
        galat instanceof Error ? galat.message : "Gagal mengirim komentar.",
      );
    } finally {
      setSibuk(false);
      setTahap(null);
    }
  }

  function pakaiContoh(contoh: string) {
    setTeks(contoh);
    areaRef.current?.focus();
  }

  return (
    <div className="mt-4">
      <textarea
        ref={areaRef}
        value={teks}
        onChange={(e) => setTeks(e.target.value)}
        disabled={sibuk || !bolehKirim}
        rows={2}
        placeholder={
          bolehKirim
            ? "Tulis komentar… coba juga teks spam judol."
            : "Menunggu layanan AI siap sebelum komentar bisa dikirim."
        }
        className="w-full resize-y rounded-xl border border-line bg-surface px-3 py-2.5 text-sm outline-none placeholder:text-muted focus:border-accent disabled:opacity-60"
      />

      <div className="mt-2 flex flex-wrap items-center gap-2">
        {CONTOH.map((contoh) => (
          <button
            key={contoh.teks}
            type="button"
            disabled={sibuk || !bolehKirim}
            onClick={() => pakaiContoh(contoh.teks)}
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
          onClick={kirim}
          disabled={sibuk || !bolehKirim || teks.trim().length === 0 || terlaluPanjang}
          className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-1.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {sibuk ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          Kirim
        </button>
      </div>

      <p className="mt-2 text-xs text-muted" role="status">
        {tahap ??
          "Chip contoh mengisi kotak di atas — pengiriman tetap di tanganmu. " +
            "Demo gratis: sekitar 5 pemeriksaan per hari per pengunjung." +
            (sisa === null ? "" : ` Sisa jatah komentar jam ini: ${sisa}.`)}
      </p>
    </div>
  );
}

type HasilJatah = { ok: true; sisa: number | null } | { ok: false; error: string };

async function periksaJatah(): Promise<HasilJatah> {
  const res = await fetch("/api/comments/quota", { cache: "no-store" });
  const data = await bacaJson(res);

  if (!res.ok) {
    return { ok: false, error: pesanGalatServer(data, res.status) };
  }

  const jatah = data as {
    allowed: boolean;
    remaining: number | null;
    error: string | null;
  };

  if (!jatah.allowed) {
    return {
      ok: false,
      error: jatah.error ?? "Jatah komentar kamu untuk jam ini sudah habis.",
    };
  }

  return { ok: true, sisa: jatah.remaining };
}

async function bacaJson(res: Response): Promise<unknown> {
  return res.json().catch(() => null);
}

/**
 * Route handler membalas `{ error: "..." }`. Kalau balasannya bukan itu — mis.
 * halaman galat dari platform — status HTTP-nya tetap ditampilkan, karena
 * "gagal" tanpa keterangan apa pun adalah yang justru dilarang aturan 4.
 */
function pesanGalatServer(data: unknown, status: number): string {
  if (typeof data === "object" && data !== null) {
    const pesan = (data as { error?: unknown }).error;
    if (typeof pesan === "string" && pesan.trim()) return pesan;
  }
  return `Server membalas ${status} tanpa keterangan.`;
}
