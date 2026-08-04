/**
 * "2 jam lalu" — stempel waktu komentar bergaya YouTube.
 *
 * Ditulis sendiri alih-alih memakai `Intl.RelativeTimeFormat` karena keluaran
 * Intl untuk bahasa Indonesia berbunyi "2 jam yang lalu" dan ikut memilih
 * satuannya dengan aturan sendiri. Di sini bentuknya harus persis mengikuti
 * mockup yang sudah disetujui, dan ambang satuannya harus bisa diuji.
 *
 * Fungsi murni dengan `sekarang` yang bisa disuntik — tanpa itu test-nya
 * bergantung pada jam saat dijalankan.
 */

const DETIK = 1_000;
const MENIT = 60 * DETIK;
const JAM = 60 * MENIT;
const HARI = 24 * JAM;
const MINGGU = 7 * HARI;
/** Bulan dan tahun dibulatkan; presisi kalender tidak berarti apa-apa di sini. */
const BULAN = 30 * HARI;
const TAHUN = 365 * HARI;

const SATUAN: [ambang: number, nama: string][] = [
  [TAHUN, "tahun"],
  [BULAN, "bulan"],
  [MINGGU, "minggu"],
  [HARI, "hari"],
  [JAM, "jam"],
  [MENIT, "menit"],
];

export function waktuRelatif(iso: string, sekarang: Date = new Date()): string {
  const waktu = new Date(iso).getTime();
  // Tanggal yang tidak terbaca menghasilkan string kosong, bukan "Invalid Date"
  // yang bocor ke layar.
  if (Number.isNaN(waktu)) return "";

  // Selisih negatif berarti jam pengunjung berbeda beberapa detik dari jam
  // server. "dalam 4 detik" pada komentar yang baru dikirim terbaca seperti bug.
  const selisih = Math.max(0, sekarang.getTime() - waktu);

  for (const [ambang, nama] of SATUAN) {
    if (selisih >= ambang) {
      return `${Math.floor(selisih / ambang)} ${nama} lalu`;
    }
  }

  return "baru saja";
}
