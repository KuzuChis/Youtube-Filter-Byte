# Tahap 9 — Watch Page & Error Handling

**Tanggal:** 2026-08-03
**Status:** disetujui user lewat brainstorming, siap masuk rencana implementasi

Dokumen ini melengkapi `2026-07-30-byte-filter-ai-portfolio-redesign-design.md`.
Di satu titik ia **menggantikan**-nya: alur "Pengunjung mengirim komentar" di §8
spec lama masih menggambarkan route handler yang memanggil `POST /predict`
sendiri. Bentuk itu sudah dibuang — alasannya di §3 dokumen ini.

---

## 1. Cakupan

Membangun halaman tonton: pemutar video, metadata, sidebar rekomendasi, kolom
komentar, Moderator's View, composer, banner cold start, tema terang/gelap, dan
penanganan galat yang diminta user pada sesi keempat (HANDOFF §9.0).

**Di luar cakupan:** dashboard admin (tahap 10), seed komentar (tahap 11), test
E2E Playwright (tahap 12).

**Termasuk cakupan, diputuskan saat brainstorming:** seed **video** dijalankan
sekarang. Tujuh video sudah terverifikasi bisa di-embed dan isinya cuma metadata
— tanpa inferensi, tanpa aturan kapitalisasi §6 — sehingga murah dan langsung
membuka pemutar, meta, dan sidebar. Seed komentar tetap tahap 11 karena butuh
±40 inferensi sungguhan.

---

## 2. Arsitektur & routing

Dua rute merender satu komponen yang sama:

| Rute | Isi |
|---|---|
| `/watch/[videoId]` | video yang diminta; `notFound()` bila tidak ada |
| `/` | video pertama menurut `sortOrder` |

`/` sengaja **bukan** daftar video. Kriteria #2 di HANDOFF §3 menuntut halaman
terbaca dalam 5 detik sebagai tiruan halaman tonton YouTube; daftar menunda
kesan pertama satu klik tanpa memberi apa pun sebagai gantinya.

Halamannya Server Component dan memanggil `db/queries` **langsung**
(`getVideo`, `listVideos`, `listComments`) — bukan `fetch` ke route handler
sendiri, karena keduanya berjalan di proses yang sama.

Client Component hanya untuk yang benar-benar hidup: bagian komentar dan banner
status ML.

### 2.1 Preferensi Moderator's View disimpan di cookie

Spec lama (§7) menyebut localStorage. Diubah jadi **cookie**, dan alasannya
lahir dari kontrak `reveal` itu sendiri.

Teks komentar judi tidak pernah meninggalkan server kecuali diminta lewat
`reveal` — itu keputusan yang sudah dikunci di `lib/comments.ts`. Artinya
**server** yang harus tahu preferensi pengunjung sebelum merender. Kalau
preferensinya di localStorage, server mustahil membacanya pada render pertama,
sehingga pengunjung yang meninggalkan toggle menyala selalu melihat baris
abu-abu dulu lalu berkedip jadi kartu merah sesudah refetch.

```
nama       bfai_reveal
nilai      "1" | "0"
httpOnly   tidak — ini preferensi tampilan, bukan identitas
sameSite   lax
path       /
max-age    1 tahun
```

Tidak bersinggungan dengan `jg_uid` maupun cookie sesi admin. Refetch di klien
tetap ada untuk saat toggle ditekan; yang hilang hanya kedipan pada kunjungan
berikutnya.

---

## 3. Alur composer

Urutannya, dan urutan inilah yang menghemat kuota pengunjung:

1. **Validasi di klien** — `lib/validation.ts` yang sudah ada (512 byte, tidak
   kosong), sehingga aturannya tetap satu dengan `validate_text()` di Python.
2. **Preflight kuota** — `GET /api/comments/quota`. Bila `allowed: false`,
   toast pesannya lalu **berhenti**; Space tidak disentuh.
3. **Panggil Space** — `@gradio/client`, endpoint `predict`, argumen `teks`.
4. **Simpan** — `POST /api/comments` dengan `{ videoId, text, prediction }`.

### Kenapa browser yang memanggil model

Kuota ZeroGPU dipotong dari pemanggil, dan pemanggil dari server selalu satu
identitas tak terautentikasi — satu jatah untuk seluruh dunia. Header
`X-IP-Token` yang menentukan kuota siapa yang dipakai hanya sampai lewat
`gr.Request` milik event Gradio. Rinciannya di HANDOFF §1.

Konsekuensinya browser yang melaporkan labelnya sendiri, dan itu bisa
dipalsukan. Trade-off disengaja dan sudah dicatat; bentuk laporannya tetap
diperiksa `lib/prediction.ts`.

### Sesudah 201

Respons sudah membawa komentar dalam bentuk lengkap, jadi ia disisipkan
langsung di puncak daftar tanpa refetch. Sisa jatah dikurangi di klien dan
disinkronkan lagi pada preflight berikutnya — tanpa request tambahan.

**Komentar milik pengirim sendiri selalu tampil lengkap dengan skornya, bahkan
saat Moderator's View mati.** Ini sudah terkunci di route handler dan memang
niatnya: yang komentarnya disaring harus melihat alasannya. Efek sampingnya
melayani kriteria #3 — orang yang menempel spam judol langsung melihat AI
bekerja tanpa perlu menemukan toggle-nya dulu.

### Chip contoh

Chip **mengisi textarea, tidak mengirim otomatis.** Dengan jatah ±5 sehari,
chip yang langsung menembak menghabiskan seluruh anggaran pengunjung dalam lima
klik tanpa ia sadari.

### Catatan kuota di muka

Satu baris kecil di bawah composer sejak awal: demo gratis, sekitar 5 percobaan
per hari per pengunjung. HF tidak membuka angka sisa kuota, jadi hitung mundur
tidak mungkin — hanya bisa memberi tahu di muka atau saat sudah habis, dan
keduanya dipakai.

---

## 4. Error handling — HANDOFF §9.0

Empat aturan user, dan cara masing-masing dipenuhi:

| Aturan | Bagaimana dipenuhi |
|---|---|
| 1. Batas kuota jadi peringatan jelas | kode `kuota` meneruskan pesan asli HF apa adanya berikut saran login |
| 2. Tidak ada galat tanpa toast | setiap jalur gagal berakhir di `toast.error`; tidak ada `catch` kosong |
| 3. Tidak ada infinite loop | `lib/cold-start.ts` memberi batas; galat kuota **tidak pernah** di-retry |
| 4. Galat tak dikenal tetap tampil | kode `lain` menampilkan teks aslinya, bukan "terjadi kesalahan" |

### 4.1 Klasifikasi galat — `lib/ml-errors.ts`

Fungsi murni: galat apa pun dari `@gradio/client` → `{ kode, pesan, bolehDicobaLagi }`.

| kode | dipicu oleh | perlakuan |
|---|---|---|
| `kuota` | "You have exceeded your ZeroGPU runs limit…" / "…quota (Ns requested vs. Ms left)" | pesan asli + saran login HF. **Tanpa retry.** Hari itu tidak akan berhasil |
| | | Bedanya dengan `layanan`: `kuota` habisnya jatah **pemanggil**, `layanan` jatah **Space** |
| `gpu` | "No GPU was available" | sementara — tombol coba lagi **manual**, tanpa loop otomatis |
| `validasi` | teks ditolak `validate_text()` | tampilkan apa adanya |
| `layanan` | "Space app has reached its GPU limit." / model gagal dimuat | tampilkan apa adanya, tanpa retry otomatis |
| `jaringan` | fetch gagal, timeout | tombol coba lagi manual |
| `lain` | apa pun yang tidak cocok | **teks aslinya ditampilkan utuh** |

Daftar string pesannya diambil verbatim dari HANDOFF §9.0 dan dipakai sebagai
kasus uji.

**Jebakan transport yang wajib dihindari:** endpoint `/gradio_api/call/…`
membuang isi galat (`event: error`, `data: null` — terbukti di Space). Karena
itu `@gradio/client`, yang lewat `/queue/data` dan membawa pesannya utuh. Tanpa
itu aturan 1, 2, dan 4 mustahil dipenuhi.

### 4.2 Galat dari `POST /api/comments`

Pesan server diteruskan apa adanya: 400 bila laporannya ditolak, 429 bila ada
balapan antara preflight dan simpan, 503 bila database bermasalah.

### 4.3 Banner cold start

`GET /api/ml/health` sekali saat halaman dimuat. Bila `modelLoaded` sudah
`true`, tidak ada banner dan composer aktif. Bila belum: banner muncul dan
**composer dinonaktifkan** — kalau tidak, pengunjung mengetik panjang lalu
kehilangan ketikannya.

`lib/cold-start.ts` — `jedaBerikutnya(percobaan, sudahBerapaLama)` mengembalikan
milidetik atau `null` yang berarti berhenti:

```
interval   3 detik
batas      90 detik -> berhenti, banner jadi pesan gagal + tombol coba lagi manual
```

Batasnya ada di fungsi murni, bukan di dalam `useEffect`, supaya bisa diuji dan
tidak bisa diam-diam berubah jadi loop abadi.

Endpoint ini **tidak menyentuh database**, jadi polling-nya tidak menahan Neon
tetap bangun. Membaca komentar tidak pernah bergantung pada layanan ML.

---

## 5. Berkas yang dibuat

**Modul murni — ditulis test-first, tanpa React**

```
lib/ml-errors.ts      klasifikasi galat ZeroGPU (§4.1)
lib/cold-start.ts     jeda polling berbatas (§4.3)
lib/reveal-cookie.ts  baca/tulis bfai_reveal. TANPA impor apa pun (pelajaran §5.4)
```

**Klien ML di browser**

```
lib/ml-client.ts      pembungkus @gradio/client, endpoint "predict"
```

Sengaja bernama beda dari `lib/ml.ts` yang jalur server: keduanya memotong kuota
yang berbeda, dan itu tidak boleh tertukar.

**Server Component**

```
app/page.tsx                     pilih video pertama
app/watch/[videoId]/page.tsx     getVideo + notFound()
components/watch/watch-page.tsx  susunan kolom
components/watch/video-player.tsx      iframe + tampilan cadangan bila embed gagal
components/watch/video-meta.tsx
components/watch/recommendation-list.tsx   video lain; yang sedang diputar dikeluarkan
```

**Client Component**

```
components/comments/comments-section.tsx   pemegang state
components/comments/moderator-toggle.tsx
components/comments/comment-list.tsx
components/comments/comment-item.tsx       dua tampilan mockup A dan B
components/comments/comment-composer.tsx
components/ml/ml-status-banner.tsx
```

`Toaster` (sonner) dan `ThemeProvider` (next-themes) dipasang sekali di
`app/layout.tsx`.

**Seed video**

```
db/seed-content.ts   7 video dari docs/daftar-video-youtube.txt, idempoten
```

---

## 6. Tampilan

Mengikuti mockup yang sudah disetujui
(`.superpowers/brainstorm/657-1785396211/content/moderation-reveal.html`) dan
palet YouTube di spec lama §7.

**Toggle mati (default)** — komentar terblokir menyusut jadi satu baris abu-abu:
`🛡️ Komentar disembunyikan oleh sistem moderasi · Tampilkan`

**Toggle nyala** — kartu bergaris merah di kiri, teks diblur (klik untuk
membuka), badge `⚠ JUDI 99.7%` beserta waktu inferensi. Komentar aman mendapat
badge hijau `✓ AMAN 99.8%`.

Tema terang/gelap lewat `next-themes` mengikuti sistem, CSS variable di
`globals.css`.

---

## 7. Testing

**Ditulis test-first dengan vitest:** `lib/ml-errors.ts`, `lib/cold-start.ts`,
`lib/reveal-cookie.ts`. Ketiganya murni, dan di situlah ketiga aturan §9.0
sebenarnya tinggal.

**Tidak ditambahkan sekarang:** test komponen React. Project belum punya
`@testing-library` maupun jsdom, dan tahap 12 sudah dijadwalkan menutup alur
kritisnya dengan Playwright. Menambah lapisan ketiga sekarang berarti biaya
setup untuk cakupan yang akan ditumpuk ulang.

**Konsekuensinya, ditulis terus terang:** sambungan antara komponen dan modul
murni tidak terjaga otomatis sampai tahap 12. Verifikasinya manual — jalankan
aplikasi, picu tiap jalur galat dengan sengaja (matikan layanan ML, kirim teks
513 byte, kirim laporan yang ditolak), periksa di browser.

**Satu jalur yang tidak bisa diuji end-to-end secara lokal:** galat kuota.
Gradio lokal tidak pernah mengeluarkannya. Yang bisa diuji adalah
klasifikasinya, memakai string pesan asli dari §9.0 — dan itu memang bagian
yang menentukan perlakuannya.

---

## 8. Lingkungan pengembangan

Jalankan **`python app.py`** (bukan `uvicorn main:app`), lalu arahkan keduanya
ke proses yang sama:

```
ML_SERVICE_URL=http://localhost:7860/api
NEXT_PUBLIC_ML_SPACE_URL=http://localhost:7860
```

Dua alasannya: composer memanggil Gradio lokal sehingga jatah ZeroGPU kita
sendiri tidak habis sebelum satu komponen selesai diuji, dan banner cold start
melaporkan kesiapan proses yang sama dengan yang dipanggil composer. Bentuknya
persis produksi.

Ini menggeser perintah dev di HANDOFF §7.

---

## 9. Risiko yang diketahui

- **Integritas laporan.** Browser melaporkan labelnya sendiri dan itu bisa
  dipalsukan. Disengaja, tercatat, dampaknya kosmetik pada demo.
- **Kuota ±5/hari** untuk pengunjung anonim. Angka persisnya tidak
  dipublikasikan HF; teramati habis setelah sekitar 5 inferensi dari satu IP.
- **Cold start Space** belum pernah diukur sesudah tidur. Angka ±40 detik di
  banner masih perkiraan.
- **Sambungan komponen belum terjaga test** sampai tahap 12.
