/**
 * Bentuk komentar yang dikirim ke browser.
 *
 * Satu keputusan yang menentukan seluruh Moderator's View ada di sini: teks
 * komentar yang diblokir **tidak pernah** meninggalkan server kecuali pemanggil
 * meminta `reveal`. Kalau tidak begitu, mematikan toggle hanya menyembunyikan
 * spam secara visual sementara teksnya tetap ada di dalam HTML — dan mode
 * "YouTube tiruan" berhenti berarti apa-apa.
 *
 * Saat `reveal` menyala teks judi memang sengaja dikirim ke browser. Sistem
 * moderasi sungguhan tidak akan pernah melakukannya; di sini justru itulah
 * tujuannya, karena inilah yang membuat kerja model terlihat. Tercatat di
 * spec §7 supaya tidak disalahartikan sebagai kelalaian.
 */

/** Satu baris `comments` yang sudah digabung dengan username penulisnya. */
export interface CommentRow {
  id: number;
  videoId: string;
  author: string;
  text: string;
  isSafe: boolean;
  confidence: number;
  latencyMs: number;
  modelId: string | null;
  createdAt: Date;
}

export interface Moderation {
  confidence: number;
  latencyMs: number;
  modelId: string | null;
}

export interface SerializedComment {
  id: number;
  videoId: string;
  author: string;
  /** ISO 8601 — Date tidak selamat melewati JSON. */
  createdAt: string;
  blocked: boolean;
  /** null hanya bila komentar diblokir dan reveal tidak diminta. */
  text: string | null;
  /** null saat reveal mati: tanpa Moderator's View tidak ada badge sama sekali. */
  moderation: Moderation | null;
}

export function serializeComment(
  row: CommentRow,
  reveal: boolean,
): SerializedComment {
  const blocked = !row.isSafe;

  return {
    id: row.id,
    videoId: row.videoId,
    author: row.author,
    createdAt: row.createdAt.toISOString(),
    blocked,
    text: blocked && !reveal ? null : row.text,
    moderation: reveal
      ? {
          confidence: row.confidence,
          latencyMs: row.latencyMs,
          modelId: row.modelId,
        }
      : null,
  };
}

export function serializeComments(
  rows: CommentRow[],
  reveal: boolean,
): SerializedComment[] {
  return rows.map((row) => serializeComment(row, reveal));
}
