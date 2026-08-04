/**
 * Menerjemahkan galat dari layanan inferensi menjadi keputusan tampilan.
 *
 * Kenapa modul ini ada
 * --------------------
 * Sejak browser yang memanggil Space (HANDOFF §1), galat inferensi tiba di
 * browser sebagai satu kalimat bahasa Inggris dari penjadwal ZeroGPU. Kalimat
 * itu menyimpan perbedaan yang menentukan perlakuan — jatah **pengunjung ini**
 * habis, jatah **Space** habis, GPU sedang penuh, atau teksnya memang ditolak —
 * dan ketiganya butuh reaksi yang berbeda. Tanpa satu tempat yang memutuskan,
 * pencocokan teks itu akan tersebar di beberapa komponen dan berangsur
 * menyimpang.
 *
 * Empat aturan user (HANDOFF §9.0) sebenarnya tinggal di sini:
 *
 *   1. kuota jadi peringatan jelas  -> kode `kuota`, pesan asli diteruskan
 *   2. tidak ada galat tanpa toast  -> `pesan` tidak pernah kosong
 *   3. tidak ada infinite loop      -> `bolehDicobaLagi` false untuk kegagalan
 *                                      yang tidak akan berubah hari itu juga
 *   4. galat tak dikenal tetap tampil -> kode `lain` membawa teks aslinya utuh
 *
 * Fungsi murni, tanpa impor apa pun — supaya bisa diuji tanpa jaringan, tanpa
 * Space, dan tanpa merender komponen. Itu penting justru karena satu jalur di
 * sini (kuota) tidak bisa dipicu secara lokal sama sekali.
 */

export type KodeGalatMl =
  /** Jatah **pemanggil** habis. Hari ini tidak akan berhasil. */
  | "kuota"
  /** Tidak ada GPU bebas. Sementara, dalam hitungan detik. */
  | "gpu"
  /** Teks ditolak validate_text() sebelum menyentuh model. */
  | "validasi"
  /** Layanannya yang bermasalah: jatah Space habis, model gagal dimuat. */
  | "layanan"
  /** Space tidak terjangkau: fetch gagal, timeout, config tak terbaca. */
  | "jaringan"
  /** Tidak cocok dengan apa pun di atas. */
  | "lain";

export interface GalatMl {
  kode: KodeGalatMl;
  /** Selalu terisi, dan untuk `lain` selalu teks asli galatnya. */
  pesan: string;
  /**
   * Apakah masuk akal menawarkan tombol coba lagi. Selalu **manual** — tidak
   * ada satu pun jalur di aplikasi ini yang mengulang sendiri.
   */
  bolehDicobaLagi: boolean;
}

/**
 * Ditempelkan pada galat kuota. HF sendiri sudah menyarankan login pada salah
 * satu varian pesannya; varian yang menyebut sisa detik tidak, padahal jalan
 * keluarnya sama. Ini menyamakan keduanya tanpa mengganti kalimat aslinya.
 */
export const SARAN_KUOTA =
  "Jatah GPU gratis dihitung per pengunjung dan memang kecil — sekitar 5 percobaan " +
  "sehari. Login ke huggingface.co di tab lain menambah jatahnya, atau coba lagi besok. " +
  "Komentar yang sudah ada tetap bisa dibaca.";

const PESAN_KOSONG =
  "Layanan AI gagal tanpa memberi keterangan apa pun. Coba lagi sebentar.";

/**
 * Galat bisa datang dalam tiga bentuk: `Error` yang dilempar `client.predict()`
 * (bentuk yang normal), objek status Gradio mentah, atau string. Ketiganya
 * diperlakukan sama supaya pemanggil tidak perlu tahu bedanya.
 */
function pesanDari(galat: unknown): string {
  if (typeof galat === "string") return galat;
  if (galat instanceof Error) return galat.message;

  if (typeof galat === "object" && galat !== null) {
    const pesan = (galat as { message?: unknown }).message;
    if (typeof pesan === "string") return pesan;
  }

  return "";
}

function namaDari(galat: unknown): string {
  if (galat instanceof Error) return galat.name;

  if (typeof galat === "object" && galat !== null) {
    const nama = (galat as { name?: unknown }).name;
    if (typeof nama === "string") return nama;
  }

  return "";
}

function cocok(teks: string, pola: RegExp): boolean {
  return pola.test(teks);
}

export function klasifikasiGalatMl(galat: unknown): GalatMl {
  const asli = pesanDari(galat).trim();
  const nama = namaDari(galat);

  // Diperiksa sebelum yang lain: kalimatnya ikut mengandung "GPU limit", dan
  // artinya justru kebalikan dari `kuota` — yang habis jatah Space, bukan jatah
  // pengunjung ini. Menukar keduanya membuat salah satunya berbohong kepada
  // orang yang membacanya.
  if (cocok(asli, /Space app has reached its GPU limit/i)) {
    return { kode: "layanan", pesan: asli, bolehDicobaLagi: false };
  }

  if (cocok(asli, /exceeded your .*(runs limit|quota)/i)) {
    return {
      kode: "kuota",
      // Pesan asli tetap di depan, apa adanya: ia menyebut angka dan waktu
      // tunggu yang tidak kita punya sumbernya.
      pesan: `${asli} ${SARAN_KUOTA}`,
      // Aturan 3. Retry di sini mustahil berhasil hari itu juga.
      bolehDicobaLagi: false,
    };
  }

  if (cocok(asli, /No GPU was available/i)) {
    return { kode: "gpu", pesan: asli, bolehDicobaLagi: true };
  }

  if (cocok(asli, /ZeroGPU worker error/i)) {
    // Worker yang mati menyeret satu permintaan, bukan seluruh Space.
    return { kode: "layanan", pesan: asli, bolehDicobaLagi: true };
  }

  // Cermin validate_text() di services/ml/predictor.py. Dicocokkan pada
  // kalimatnya, bukan pada kode status, karena lewat Gradio yang sampai memang
  // hanya kalimat.
  if (cocok(asli, /^Teks (tidak boleh kosong|terlalu panjang)/i)) {
    return { kode: "validasi", pesan: asli, bolehDicobaLagi: false };
  }

  if (cocok(asli, /^Model masih dimuat/i)) {
    return { kode: "layanan", pesan: asli, bolehDicobaLagi: true };
  }

  if (cocok(asli, /^Model gagal dimuat/i)) {
    // Pemuatan yang gagal tidak sembuh dengan menunggu — Space-nya perlu
    // di-restart. Menawarkan tombol coba lagi hanya mengundang orang menekannya
    // berkali-kali.
    return { kode: "layanan", pesan: asli, bolehDicobaLagi: false };
  }

  if (
    nama === "TimeoutError" ||
    nama === "AbortError" ||
    cocok(asli, /Failed to fetch|NetworkError|Load failed|aborted/i) ||
    cocok(asli, /Could not resolve app config|Cannot connect to SSE endpoint/i)
  ) {
    return {
      kode: "jaringan",
      pesan: asli
        ? `Layanan AI tidak dapat dihubungi: ${asli}`
        : "Layanan AI tidak dapat dihubungi.",
      bolehDicobaLagi: true,
    };
  }

  // Aturan 4: apa pun yang tersisa tetap ditampilkan utuh. Halaman yang diam
  // adalah kegagalan yang lebih buruk daripada pesan yang jelek.
  return {
    kode: "lain",
    pesan: asli || PESAN_KOSONG,
    // Kita tidak tahu apakah ini sementara, dan menawarkan tombol coba lagi
    // untuk kegagalan permanen mengundang penekanan berulang — infinite loop
    // yang dijalankan tangan manusia.
    bolehDicobaLagi: false,
  };
}
