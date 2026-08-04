"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";

import type { JumlahKomentar } from "@/components/watch/watch-page";
import type { SerializedComment } from "@/lib/comments";
import { serialisasiRevealCookie } from "@/lib/reveal-cookie";

import { CommentComposer } from "./comment-composer";
import { CommentList } from "./comment-list";
import { ModeratorToggle } from "./moderator-toggle";

/**
 * Pemegang state kolom komentar.
 *
 * Data awalnya datang dari server sudah dalam bentuk final — termasuk sudah
 * disaring menurut cookie `bfai_reveal`. Komponen ini hanya mengurus apa yang
 * berubah sesudahnya: sakelar Moderator's View dan komentar yang baru dikirim.
 */
export function CommentsSection({
  videoId,
  komentarAwal,
  jumlahAwal,
  revealAwal,
}: {
  videoId: string;
  komentarAwal: SerializedComment[];
  jumlahAwal: JumlahKomentar;
  revealAwal: boolean;
}) {
  const [komentar, setKomentar] = useState(komentarAwal);
  const [jumlah, setJumlah] = useState(jumlahAwal);
  const [reveal, setReveal] = useState(revealAwal);
  const [sibuk, setSibuk] = useState(false);

  /**
   * Komentar yang dikirim pengunjung ini dalam sesi ini, disimpan dalam bentuk
   * lengkapnya.
   *
   * Ada karena janji "komentar milik pengirim sendiri selalu tampil lengkap
   * dengan skornya" harus bertahan melewati refetch. Route handler memberi
   * bentuk lengkap itu sekali, saat 201; sesudah daftar diambil ulang dengan
   * `reveal=false`, komentar yang sama kembali datang tanpa teks. Peta ini yang
   * menimpanya kembali.
   */
  const [milikSendiri, setMilikSendiri] = useState<Map<number, SerializedComment>>(
    () => new Map(),
  );

  const ditampilkan = useMemo(
    () => komentar.map((satu) => milikSendiri.get(satu.id) ?? satu),
    [komentar, milikSendiri],
  );

  const idMilikSendiri = useMemo(
    () => new Set(milikSendiri.keys()),
    [milikSendiri],
  );

  const ubahReveal = useCallback(
    async (nyala: boolean) => {
      setSibuk(true);
      try {
        const res = await fetch(
          `/api/videos/${videoId}/comments?reveal=${nyala ? "true" : "false"}`,
          { cache: "no-store" },
        );
        const data = await res.json().catch(() => null);

        if (!res.ok) {
          const pesan =
            (typeof data === "object" && data !== null
              ? (data as { error?: string }).error
              : null) ?? `Server membalas ${res.status}.`;
          // Sakelar tidak digerakkan: menampilkannya menyala padahal daftarnya
          // tidak berubah adalah kebohongan kecil yang membuat seluruh fitur
          // terasa rusak.
          toast.error(`Gagal mengubah Moderator's View: ${pesan}`);
          return;
        }

        const { comments, counts } = data as {
          comments: SerializedComment[];
          counts: JumlahKomentar;
        };

        setKomentar(comments);
        setJumlah(counts);
        setReveal(nyala);
        // Preferensi ditulis setelah server benar-benar menjawab, supaya
        // kunjungan berikutnya tidak dirender untuk keadaan yang gagal.
        document.cookie = serialisasiRevealCookie(nyala);
      } catch (galat) {
        toast.error(
          galat instanceof Error
            ? `Gagal mengubah Moderator's View: ${galat.message}`
            : "Gagal mengubah Moderator's View.",
        );
      } finally {
        setSibuk(false);
      }
    },
    [videoId],
  );

  const terkirim = useCallback((baru: SerializedComment, diblokir: boolean) => {
    // Respons 201 sudah membawa komentar dalam bentuk lengkap, jadi ia
    // disisipkan langsung tanpa mengambil ulang seluruh daftar.
    setKomentar((sebelumnya) => [baru, ...sebelumnya]);
    setMilikSendiri((sebelumnya) => new Map(sebelumnya).set(baru.id, baru));
    setJumlah((sebelumnya) => ({
      total: sebelumnya.total + 1,
      visible: sebelumnya.visible + (diblokir ? 0 : 1),
      blocked: sebelumnya.blocked + (diblokir ? 1 : 0),
    }));
  }, []);

  const mintaReveal = useCallback(() => {
    if (!reveal) void ubahReveal(true);
  }, [reveal, ubahReveal]);

  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="text-base font-medium">
          <span className="font-mono">{jumlah.visible}</span> Komentar
        </h2>

        {jumlah.blocked > 0 ? (
          <p className="text-xs text-muted">
            <span className="font-mono">{jumlah.blocked}</span> disaring sistem
            moderasi
          </p>
        ) : null}

        <div className="ml-auto">
          <ModeratorToggle nyala={reveal} sibuk={sibuk} onUbah={ubahReveal} />
        </div>
      </div>

      <CommentComposer videoId={videoId} onTerkirim={terkirim} />

      <div className="mt-4">
        <CommentList
          komentar={ditampilkan}
          idMilikSendiri={idMilikSendiri}
          onMintaReveal={mintaReveal}
        />
      </div>
    </section>
  );
}
