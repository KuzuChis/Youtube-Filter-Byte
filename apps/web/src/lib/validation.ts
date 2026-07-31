/**
 * Validasi input komentar.
 *
 * Aturannya harus identik dengan `validate_text()` di services/ml/predictor.py.
 * Duplikasi ini disengaja: sisi klien memberi umpan balik instan tanpa menunggu
 * jaringan, sisi server tetap menjadi penentu. Test di validation.test.ts
 * menjaga keduanya tidak menyimpang.
 */

export const MAX_INPUT_BYTES = 512;

/** Panjang UTF-8 dalam byte — bukan jumlah karakter. */
export function byteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

export type ValidationResult =
  | { ok: true; text: string }
  | { ok: false; error: string };

/**
 * Batas dihitung per byte, bukan per karakter, karena ByT5 memproses byte.
 * Bedanya nyata: satu emoji memakan 4 byte, dan spam judol penuh emoji —
 * 129 emoji sudah melewati batas meski baru 129 karakter.
 */
export function validateComment(text: string): ValidationResult {
  const trimmed = text.trim();

  if (!trimmed) {
    return { ok: false, error: "Komentar tidak boleh kosong." };
  }

  const bytes = byteLength(trimmed);
  if (bytes > MAX_INPUT_BYTES) {
    return {
      ok: false,
      error: `Komentar terlalu panjang (${bytes} byte). Maksimal ${MAX_INPUT_BYTES} byte.`,
    };
  }

  return { ok: true, text: trimmed };
}
