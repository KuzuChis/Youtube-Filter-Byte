"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

import { jedaBerikutnya } from "@/lib/cold-start";
import { klasifikasiGalatMl } from "@/lib/ml-errors";

/**
 * Kesiapan layanan ML, dibagi antara banner dan composer.
 *
 * Kenapa berupa context dan bukan state di dalam banner: composer **harus**
 * dinonaktifkan selama model belum siap — kalau tidak, pengunjung mengetik
 * panjang lalu kehilangan ketikannya begitu pengiriman gagal. Keduanya karena
 * itu membaca satu keadaan yang sama; dua pemeriksaan terpisah akan berbeda
 * pendapat cepat atau lambat.
 *
 * Batas pengulangannya tinggal di `lib/cold-start.ts`, bukan di sini. Itu
 * disengaja: di dalam efek React batas seperti itu tidak bisa diuji, dan aturan
 * 3 di HANDOFF §9.0 ("jangan sampai ada infinite loop") adalah permintaan
 * langsung user, bukan preferensi gaya.
 */

export type KeadaanMl =
  /** Pengecekan pertama belum selesai. */
  | "memeriksa"
  /** Model siap. Tidak ada banner, composer aktif. */
  | "siap"
  /** Model belum siap, pengecekan masih berjalan. */
  | "belum"
  /** Batas 90 detik terlampaui. Berhenti; tombol coba lagi manual. */
  | "menyerah";

export interface StatusMl {
  keadaan: KeadaanMl;
  /** Pesan dari server atau dari klasifikasi galat — selalu layak dibaca. */
  pesan: string | null;
  /** Pengunjung boleh mengirim komentar. */
  bolehKirim: boolean;
  cobaLagi: () => void;
}

const Konteks = createContext<StatusMl | null>(null);

export function useStatusMl(): StatusMl {
  const status = useContext(Konteks);
  if (!status) {
    throw new Error("useStatusMl dipakai di luar MlStatusProvider.");
  }
  return status;
}

export function MlStatusProvider({ children }: { children: React.ReactNode }) {
  const [keadaan, setKeadaan] = useState<KeadaanMl>("memeriksa");
  const [pesan, setPesan] = useState<string | null>(null);
  // Menaikkan angka ini memulai ulang seluruh siklus pengecekan. Satu-satunya
  // yang menaikkannya adalah tombol coba lagi — tidak ada jalur otomatis.
  const [putaran, setPutaran] = useState(0);

  useEffect(() => {
    let batal = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const mulai = Date.now();
    let percobaan = 0;

    async function periksa() {
      percobaan++;

      try {
        const res = await fetch("/api/ml/health", { cache: "no-store" });
        const data = await res.json();
        if (batal) return;

        if (data.modelLoaded) {
          setKeadaan("siap");
          setPesan(null);
          return;
        }

        setKeadaan("belum");
        setPesan(
          data.loadError
            ? `Model gagal dimuat di layanan AI: ${data.loadError}`
            : (data.message ?? "Layanan AI belum siap."),
        );
      } catch (galat) {
        if (batal) return;
        // Tidak ada catch yang menelan: apa pun yang terjadi di sini berakhir
        // sebagai kalimat yang dibaca pengunjung (aturan 2 & 4 di §9.0).
        setKeadaan("belum");
        setPesan(klasifikasiGalatMl(galat).pesan);
      }

      const jeda = jedaBerikutnya(percobaan, Date.now() - mulai);
      if (jeda === null) {
        setKeadaan("menyerah");
        return;
      }
      timer = setTimeout(periksa, jeda);
    }

    periksa();

    return () => {
      batal = true;
      clearTimeout(timer);
    };
  }, [putaran]);

  const cobaLagi = useCallback(() => {
    setKeadaan("memeriksa");
    setPesan(null);
    setPutaran((n) => n + 1);
  }, []);

  return (
    <Konteks.Provider
      value={{
        keadaan,
        pesan,
        // Selama pengecekan pertama composer dibiarkan hidup: di keadaan normal
        // model memang sudah siap, dan mengunci input untuk menunggu jawaban
        // yang hampir selalu "siap" membuat halaman terasa rusak. Pengiriman
        // yang telanjur jalan tetap punya penanganan galatnya sendiri.
        bolehKirim: keadaan === "siap" || keadaan === "memeriksa",
        cobaLagi,
      }}
    >
      {children}
    </Konteks.Provider>
  );
}
