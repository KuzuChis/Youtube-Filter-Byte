/**
 * Utilitas kecil untuk route handler.
 *
 * Modul ini sengaja **tanpa impor apa pun** — tidak ada database, tidak ada
 * `jose`. Dengan begitu ia bisa diuji tanpa menyalakan Postgres, dan pelajaran
 * dari session-cookies.ts (HANDOFF.md §4.6) tidak terulang. Penjaga yang butuh
 * database ada di guards.ts.
 */

export function jsonError(message: string, status: number): Response {
  return Response.json({ error: message }, { status });
}

/** Body JSON, atau null bila kosong/rusak — pemanggil yang memutuskan pesannya. */
export async function readJson(request: Request): Promise<unknown> {
  return request.json().catch(() => null);
}

/** `?reveal=true` — apa pun selain itu dianggap mati. */
export function wantsReveal(url: string): boolean {
  return new URL(url).searchParams.get("reveal") === "true";
}

/**
 * Vercel Cron mengirim `Authorization: Bearer <CRON_SECRET>`.
 *
 * Gagal tertutup: bila secret belum di-set, endpoint penghapus data ditolak
 * untuk semua orang. Kesalahan konfigurasi seharusnya mematikan fitur, bukan
 * membuka pintu penghapusan bagi siapa saja.
 */
export function isCronAuthorized(
  header: string | null,
  secret: string | undefined,
): boolean {
  if (!secret) return false;
  return header === `Bearer ${secret}`;
}
