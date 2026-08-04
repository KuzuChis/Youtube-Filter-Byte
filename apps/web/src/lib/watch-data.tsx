import { cookies } from "next/headers";
import { notFound } from "next/navigation";

import { WatchPage } from "@/components/watch/watch-page";
import { getVideo, listComments, listVideos } from "@/db/queries";
import { serializeComments } from "@/lib/comments";
import { REVEAL_COOKIE, bacaRevealDariNilai } from "@/lib/reveal-cookie";

/**
 * Pengambilan data yang dipakai bersama oleh `/` dan `/watch/[videoId]`.
 *
 * Dua rute itu merender komponen yang sama persis; satu-satunya bedanya video
 * mana yang dipilih. Menyalin fungsi ini ke dua berkas hanya membuka peluang
 * keduanya menyimpang tanpa ada yang menyadarinya.
 *
 * @param videoId `null` berarti "video pertama menurut sortOrder" — bentuk yang
 *                dipakai beranda.
 */
export async function muatWatchPage(videoId: string | null) {
  // Preferensi Moderator's View dibaca **sebelum** komentar diserialisasi.
  // Inilah alasan preferensinya disimpan di cookie dan bukan localStorage:
  // teks komentar yang diblokir tidak pernah meninggalkan server kecuali
  // diminta (lib/comments.ts), jadi servernya harus tahu lebih dulu. Kalau
  // tidak, pengunjung yang meninggalkan toggle menyala selalu melihat baris
  // abu-abu dulu, lalu berkedip jadi kartu merah sesudah refetch.
  const [semuaVideo, jar] = await Promise.all([listVideos(), cookies()]);
  const reveal = bacaRevealDariNilai(jar.get(REVEAL_COOKIE)?.value);

  // listVideos() sudah mengurutkan menurut sortOrder, jadi yang pertama memang
  // yang dimaksud beranda.
  const dipilih = videoId
    ? ((await getVideo(videoId)) ?? notFound())
    : (semuaVideo[0] ?? notFound());

  const baris = await listComments(dipilih.id);
  const blocked = baris.filter((row) => !row.isSafe).length;

  return (
    <WatchPage
      video={dipilih}
      semuaVideo={semuaVideo}
      komentar={serializeComments(baris, reveal)}
      jumlah={{
        total: baris.length,
        visible: baris.length - blocked,
        blocked,
      }}
      reveal={reveal}
    />
  );
}
