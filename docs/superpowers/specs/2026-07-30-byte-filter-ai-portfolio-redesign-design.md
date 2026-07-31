# Byte Filter AI — Redesign Portfolio

**Tanggal:** 2026-07-30
**Status:** Design — menunggu review
**Repo:** `KuzuChis/yt-comment-filter-ai`

---

## 1. Konteks & Tujuan

Skripsi sudah selesai dan sudah dikumpulkan. Aplikasi Streamlit yang ada (`src/`, 871 baris)
tetap menjadi artefak akademik dan **tidak boleh dihapus**.

Tujuan pekerjaan ini berbeda dari tujuan skripsi: menjadikan project ini **karya portfolio**
yang menarik bagi recruiter dan hiring manager.

Kriteria keberhasilan, berurut sesuai bobotnya:

1. **Bisa diklik dan langsung jalan.** Live demo publik tanpa perlu clone, install, atau setup.
   Ini bobotnya jauh di atas yang lain — portfolio yang hanya berupa screenshot nilainya turun drastis.
2. **Terbaca bagus dalam 5 detik.** Tiruan halaman tonton YouTube yang meyakinkan.
3. **AI-nya terlihat bekerja.** Kelemahan terbesar versi Streamlit: komentar judi hilang diam-diam,
   pengunjung tidak melihat apa pun terjadi.
4. **Kode enak dibaca di GitHub.** Struktur jelas, skema database terlihat sebagai kode.

### Nama produk

**Byte Filter AI.** Namanya merujuk pada arsitektur modelnya: ByT5 bekerja di tingkat **byte**,
bukan token kata. Itu justru alasan model ini cocok untuk spam judol, yang penuh trik penyamaran
karakter (`j*d*l`, `sl0t`, sisipan emoji, huruf berselang-seling) — trik yang membuat tokenizer
berbasis kata tersandung, tapi tidak berpengaruh pada model berbasis byte. Nama ini menjelaskan
keputusan teknis sekaligus fungsinya, dan layak diangkat di README.

Klaim ini sudah diuji terhadap model sungguhan, dan hasilnya mendukungnya dengan kuat —
justru teks yang paling disamarkan yang paling yakin dideteksi:

| Teks | Label | Confidence |
|---|---|---|
| `sl0t g4c0r m4xwin depo 10rb` | judi | **1.0000** |
| `J*D*L online gampang menang, daftar sekarang` | judi | **0.9999** |
| `main di gacor188 depo 10rb langsung wd jutaan link di bio` | judi | 1.0000 |
| `Terima kasih sudah mengedukasi soal bahaya judol` | aman | 1.0000 |

Baris terakhir sama pentingnya: model **tidak sekadar mencocokkan kata kunci**. Komentar
edukatif yang menyebut "judol" tetap dinilai aman dengan keyakinan penuh — syarat mutlak,
karena video yang di-seed bertema bahaya judi online dan kolom komentarnya wajar
dipenuhi kata tersebut.

### Aset yang sudah terverifikasi

Model: `Antonius38/model_ByT5_small_YTcomment` (HuggingFace Hub, ByT5-small fine-tuned, ±1.1 GB).

Confusion matrix asli, dibaca dari `model_visuals/Model_ByT5_v1_confusion_matrix.png`:

|                       | Prediksi Judi | Prediksi Bukan Judi | Total |
|-----------------------|--------------:|--------------------:|------:|
| **Aktual Judi**       |       517 (TP) |               9 (FN) |   526 |
| **Aktual Bukan Judi** |         0 (FP) |          2486 (TN)   |  2486 |
| **Total**             |           517 |                2495 |  3012 |

Diverifikasi ulang terhadap README: accuracy = 3003/3012 = **0.99701** ✓,
weighted precision = **0.99702** ✓, weighted recall = **0.99701** ✓, weighted F1 = **0.99700** ✓.

**FP = 0** adalah karakteristik yang layak ditonjolkan: model tidak pernah salah menuduh
komentar sah sebagai judi. Kelemahannya di sisi recall — 9 dari 526 komentar judi lolos.
Untuk sistem moderasi ini trade-off yang tepat: meloloskan spam lebih baik daripada
menghapus komentar orang tak bersalah.

---

## 2. Non-Goals

Ditetapkan secara eksplisit agar tidak menyelinap masuk saat implementasi:

- **Tidak ada multi-bahasa.** UI berbahasa Indonesia. README ditulis dalam bahasa Inggris
  untuk pembaca internasional. (Sempat dipertimbangkan lalu dibatalkan — model hanya
  memahami teks Indonesia, sehingga UI English akan menjanjikan sesuatu yang tidak bisa ditepati.)
- **Tidak ada landing page.** Konteks project disampaikan lewat README.
- **Tidak ada halaman register publik.** Pengunjung otomatis dapat identitas tamu.
- **Tidak ada retraining, upload model, atau eksperimen ML di dalam aplikasi.**
- **Tidak menyentuh Supabase lama.** Project Supabase skripsi dibiarkan apa adanya sebagai arsip.
- **Tidak meniru seluruh YouTube.** Hanya halaman tonton: satu video, sidebar rekomendasi, kolom komentar.

---

## 3. Arsitektur

```
                    ┌──────────────────────┐
   Browser ────────>│  Next.js @ Vercel    │
                    │  UI + Route Handlers │
                    └───┬──────────────┬───┘
                        │              │
              Drizzle   │              │  HTTP/JSON
                        v              v
              ┌──────────────┐   ┌──────────────────────┐
              │ Neon Postgres│   │ FastAPI @ HF Spaces  │
              │   (data)     │   │  ByT5 (inferensi)    │
              └──────────────┘   └──────────────────────┘
```

**Layanan ML bersifat stateless** — tidak mengenal database sama sekali. Ia menerima teks dan
mengembalikan label + confidence + latensi. Next.js yang memutuskan apa yang disimpan.
Pemisahan ini membuat layanan ML bisa diskalakan, diuji, dan diganti secara independen.

### Keputusan & alasannya

| Keputusan | Alasan |
|---|---|
| **Next.js** (bukan Vite) | Browser hanya bicara ke Next.js, sehingga **tidak ada masalah CORS sama sekali**. Kunci database & URL layanan ML tetap di server. Stack yang paling dikenali recruiter. |
| **FastAPI di HF Spaces** | Model 1.1 GB tidak muat di Vercel. HF Spaces gratis (2 vCPU / 16 GB) dan model sudah ada di HF Hub — ditarik saat startup, tidak perlu commit file besar ke Git. |
| **Neon** (bukan Supabase) | Supabase free **dijeda setelah ~7 hari idle** dan butuh klik manual — fatal untuk portfolio yang dibuka sewaktu-waktu. Neon menidurkan compute tapi **bangun sendiri otomatis**. Fitur Supabase lain (Auth, Storage, Realtime) memang tidak dipakai. |
| **Drizzle ORM** | Skema database jadi kode TypeScript yang type-safe dan terbaca di repo, migration tersimpan di Git. |
| **shadcn/ui** | Radix primitives + Tailwind, kodenya di-copy ke repo (bukan dependency), sehingga bebas dioprek untuk meniru gaya YouTube. |

---

## 4. Struktur Repo

Satu repo, tiga bagian:

```
/
├── apps/web/                  Next.js (App Router, TypeScript)
│   ├── src/app/               routes + route handlers
│   ├── src/components/        komponen UI
│   ├── src/db/                skema & query Drizzle
│   ├── src/lib/               auth, ml-client, util
│   └── drizzle/               file migration
│
├── services/ml/               FastAPI
│   ├── main.py                endpoint
│   ├── predictor.py           logika model (dipindah dari model_handler.py)
│   ├── requirements.txt
│   └── Dockerfile             untuk HF Spaces
│
├── legacy/streamlit/          arsip versi skripsi, tidak diubah
│   ├── app.py  auth.py  model_handler.py  pages.py  style.css
│   └── README.md              catatan bahwa ini versi asli skripsi
│
├── docs/
├── model_visuals/
└── README.md                  bahasa Inggris
```

`src/` yang sekarang dipindah utuh ke `legacy/streamlit/`. Tidak ada baris yang diubah di sana.

### Perbaikan wajib pada `.gitignore`

`.gitignore` saat ini memuat baris `*.json`. Baris itu akan **memblokir `package.json`,
`tsconfig.json`, `components.json`, dan seluruh file konfigurasi Next.js** — project tidak akan
bisa di-commit. Baris tersebut harus dipersempit menjadi hanya file JSON besar yang memang
tidak diinginkan (mis. `model/**/*.json`). Tambahkan juga `.superpowers/`, `node_modules/`, `.next/`.

---

## 5. Skema Database

Ditulis dengan Drizzle di `apps/web/src/db/schema.ts`.

```
users
  id             serial       PK
  username       text         UNIQUE, NOT NULL
  password_hash  text         NULL untuk guest
  role           enum         'guest' | 'admin'
  created_at     timestamptz  default now()

videos
  id             text         PK — YouTube video ID
  title          text         NOT NULL
  channel        text         NOT NULL
  channel_handle text
  views          bigint
  published_at   timestamptz
  duration_sec   integer
  sort_order     integer      urutan di sidebar rekomendasi

models
  id                text      PK — mis. 'Model_ByT5_v1'
  hf_repo           text      'Antonius38/model_ByT5_small_YTcomment'
  is_active         boolean
  accuracy          numeric(8,5)
  precision_avg     numeric(8,5)
  recall_avg        numeric(8,5)
  f1_avg            numeric(8,5)
  precision_judi    numeric(8,5)   precision_bukan_judi  numeric(8,5)
  recall_judi       numeric(8,5)   recall_bukan_judi     numeric(8,5)
  f1_judi           numeric(8,5)   f1_bukan_judi         numeric(8,5)
  tp, fp, fn, tn    integer        ← BARU: untuk heatmap
  notes             text

comments
  id             serial       PK
  video_id       text         FK → videos.id, ON DELETE CASCADE
  user_id        integer      FK → users.id, ON DELETE CASCADE
  text           text         NOT NULL
  is_safe        boolean      NOT NULL — true = aman, false = judi
  confidence     real         NOT NULL   ← BARU
  latency_ms     integer      NOT NULL   ← BARU
  model_id       text         FK → models.id
  is_seed        boolean      default false  ← BARU: dilindungi dari cron pembersih
  created_at     timestamptz  default now()

  INDEX (video_id, created_at DESC)
  INDEX (user_id)
```

### Perubahan terhadap skema skripsi, beserta alasannya

| Skema lama | Skema baru | Alasan |
|---|---|---|
| `User.Username` sebagai PK | `users.id` serial, username UNIQUE | Username sebagai PK membuat FK rapuh dan rename mustahil. |
| `User.Password` plaintext | `password_hash` (bcrypt) | `auth.py:56` membandingkan password mentah. Tidak bisa dibawa ke portfolio publik. |
| `User.Status` boolean | `role` enum `guest`/`admin` | Boolean tidak bisa merepresentasikan guest. Nilai `user` sengaja tidak ada karena tidak ada halaman register publik (§2). |
| — | **`videos`** | Sidebar rekomendasi yang bisa diklik membutuhkannya. |
| `Komentar_Video` tanpa video | **`video_id`** | Komentar harus terpisah per video. UI lama menampilkan `Video ID: 356MRZ6P5h0` sebagai teks hardcoded yang bahkan tidak cocok dengan video yang diputar (`ew1mimPIIhE`). |
| — | **`confidence`, `latency_ms`** | Moderator's View menampilkan skor keyakinan dan waktu inferensi. Overview menampilkan latensi rata-rata. Tanpa kolom ini tidak ada angka untuk ditampilkan. |
| — | **`is_seed`** | Membedakan data demo yang dilindungi dari komentar pengunjung yang akan dibersihkan cron. |
| — | **`models.tp/fp/fn/tn`** | Heatmap confusion matrix mengambil dari database, bukan PNG statis. |

Nilai seed untuk `models` diambil dari angka terverifikasi di §1.

---

## 6. Kontrak API

### Layanan ML (FastAPI)

```
GET  /health
  → { "status": "ok", "model_loaded": true, "model_id": "Model_ByT5_v1", "device": "cpu" }
  Selalu merespons cepat. model_loaded=false selama model masih dimuat.

POST /predict
  body → { "text": "..." }
  200  → { "label": "judi" | "aman", "confidence": 0.9971, "latency_ms": 842 }
  400  → teks kosong, atau melebihi 512 byte UTF-8
  503  → model belum selesai dimuat
```

Logika inferensi dipindahkan apa adanya dari `model_handler.py:80-116`. Perlu dicatat:
confidence dihitung dari softmax **token pertama** yang di-generate. Karena ByT5 bekerja
di tingkat byte, `"judi"` dan `"aman"` berbeda sejak byte pertama (`j`=106 vs `a`=97),
sehingga pendekatan ini valid untuk membedakan kedua label.

Validasi 512 byte UTF-8 dari `pages.py:32-55` dipindahkan ke layanan ML dan **juga**
diduplikasi di Next.js untuk umpan balik instan di sisi klien.

### Next.js Route Handlers

```
POST   /api/comments              { videoId, text } → komentar tersimpan + hasil moderasi
GET    /api/videos                daftar video untuk sidebar
GET    /api/videos/[id]/comments  ?reveal=true untuk menyertakan yang diblokir
GET    /api/ml/health             proxy ke /health layanan ML

POST   /api/auth/login            { username, password } → set cookie sesi
POST   /api/auth/logout

GET    /api/admin/overview        angka agregat untuk halaman Overview
GET    /api/admin/models          daftar model + metrik
GET    /api/admin/users           tabel risiko user
POST   /api/admin/check-text      { text } → hasil prediksi tanpa menyimpan
GET    /api/cron/cleanup          dipanggil Vercel Cron
```

Seluruh route `/api/admin/*` diverifikasi `role === 'admin'` di server.

---

## 7. Halaman & Komponen

### Watch page — `/` dan `/watch/[videoId]`

Tata letak YouTube: player + metadata di kolom kiri (lebar), sidebar rekomendasi di kanan,
kolom komentar di bawah player. Di layar sempit sidebar turun ke bawah komentar.

Komponen:
- `VideoPlayer` — iframe YouTube resmi, dengan tampilan cadangan bila embed gagal
- `VideoMeta` — judul, channel, jumlah view, tombol like/share (dekoratif)
- `RecommendationList` — kartu video bisa diklik, thumbnail dari `i.ytimg.com/vi/<id>/mqdefault.jpg`
- `CommentComposer` — input + chip contoh spam siap-klik
- `CommentList` / `CommentItem`
- `ModeratorToggle`
- `MlStatusBanner` — status cold start

### Moderator's View

Satu toggle, dua keadaan. Keduanya sudah disetujui lewat mockup:

**Mati (default)** — meniru YouTube asli. Komentar terblokir menyusut jadi satu baris abu-abu:
`🛡️ Komentar disembunyikan oleh sistem moderasi · Tampilkan`

**Nyala** — komentar terblokir terbuka sebagai kartu bergaris merah di kiri, teksnya diblur
(klik untuk membuka), dengan badge `⚠ JUDI 99.7%` dan waktu inferensi. Komentar aman
mendapat badge hijau `✓ AMAN 99.8%`.

Preferensi toggle disimpan di localStorage.

> **Catatan keamanan yang disengaja:** saat `reveal=true`, teks spam judi dikirim ke browser.
> Sistem moderasi sungguhan tidak akan pernah melakukan ini. Di sini hal tersebut **memang
> tujuannya** — inilah yang membuat kerja AI-nya terlihat. Keputusan ini dicatat agar
> tidak disalahartikan sebagai kelalaian.

### Admin dashboard — `/admin`

Struktur Opsi B: sidebar nav dengan empat section.

**Overview** (halaman pertama) — empat kartu angka: total komentar diproses, jumlah &
persentase diblokir, akurasi model aktif, latensi rata-rata. Di bawahnya grafik batang
deteksi 14 hari terakhir dan daftar ringkas user paling berisiko.

> Grafik 14 hari ini akan kosong kalau hanya mengandalkan komentar pengunjung, karena cron
> membersihkan komentar non-seed berumur lebih dari 3 hari (§9). Karena itu **komentar seed
> diberi `created_at` yang tersebar mundur selama 14 hari** dan tidak pernah dihapus, sehingga
> grafiknya selalu terisi. Komentar pengunjung menumpuk di atasnya.

**Model Evaluation** — pemilih model, empat kartu metrik, tabel metrik per-label,
dan confusion matrix sebagai heatmap 2×2 dengan TN/FP/FN/TP beserta persentasenya.

**User Risk** — tabel yang bisa dicari dan disortir (bukan tumpukan kartu seperti
`pages.py:227-269`, yang tidak akan terbaca begitu user-nya belasan). Kolom: user,
jumlah komentar, jumlah diblokir, bar risiko, status SAFE/WARNING/DANGEROUS.
Klik baris membuka riwayat komentar user tersebut.

**Check Text** — textarea + chip contoh, hasil berupa kartu label + confidence + latensi.
Tidak menyimpan ke database.

**Keterbatasan Model** — ditambahkan 2026-07-31 atas keputusan user. Memajang
apa adanya bahwa model memakai jalan pintas kapitalisasi (§12): tabel tiga
strategi normalisasi, probe byte pertama, dan penjelasan *shortcut learning*
beserta selisih 99.7% (test set) vs ±33% salah tuduh (komentar diketik nyata).

Angkanya dibaca dari `services/ml/experiments/hasil-kapitalisasi.json` — hasil
pengukuran yang bisa dijalankan ulang, bukan angka yang diketik ulang.

Alasannya bukan kejujuran demi kejujuran: menemukan *shortcut learning* pada
model sendiri lalu mengukurnya dengan eksperimen terkontrol adalah kemampuan
yang justru ingin ditunjukkan. Section ini jangan diperhalus jadi basa-basi.

### Tema terang & gelap

Diimplementasikan dengan CSS variable + `next-themes`, default mengikuti preferensi sistem.
Palet mengikuti YouTube:

| Token | Gelap | Terang |
|---|---|---|
| background | `#0f0f0f` | `#ffffff` |
| teks utama | `#f1f1f1` | `#0f0f0f` |
| teks sekunder | `#aaaaaa` | `#606060` |
| garis | `#272727` | `#e5e5e5` |
| aksen tautan | `#3ea6ff` | `#065fd4` |
| bahaya | `#f2545b` | `#c5221f` |
| aman | `#5ddba4` | `#1e8e3e` |

---

## 8. Alur Utama

### Pengunjung mengirim komentar

1. Middleware memeriksa cookie `jg_uid`. Bila tidak ada, dibuat baris `users` baru dengan
   role `guest` dan username `guest_<6 hex>`, lalu cookie httpOnly di-set.
2. Klien memvalidasi panjang 512 byte, lalu `POST /api/comments`.
3. Route handler memvalidasi ulang, memanggil `POST /predict` di layanan ML.
4. Hasil disimpan ke `comments` beserta `confidence` dan `latency_ms`.
5. Respons dikembalikan; daftar komentar diperbarui.
6. Bila terdeteksi judi, muncul toast: "Komentar kamu disaring sistem moderasi" —
   pengunjung tahu sesuatu terjadi. Dengan Moderator's View nyala, ia langsung melihat alasannya.

### Cold start layanan ML

1. Watch page memanggil `GET /api/ml/health` saat dimuat.
2. Bila `model_loaded` bernilai false, `MlStatusBanner` muncul: "Membangunkan model AI…
   biasanya butuh ±40 detik", dan `CommentComposer` dinonaktifkan dengan penjelasan.
3. Health di-poll tiap 3 detik hingga siap, lalu banner hilang dan input aktif.
4. Bila lewat 90 detik masih belum siap, banner berubah jadi pesan gagal beserta tombol coba lagi.

Membaca komentar yang sudah ada **tidak bergantung pada layanan ML** — halaman tetap penuh
dan enak dilihat meski model belum bangun.

### Login admin

Form login memajang kredensial demo (`admin` / `demo123`) tepat di atas kolom isian,
sehingga pengunjung bisa langsung masuk tanpa menebak. Password diverifikasi dengan bcrypt.
Sesi disimpan sebagai cookie httpOnly bertanda tangan.

---

## 9. Seed Data & Perawatan

### Seed

- **6–8 video YouTube nyata** bertema bahaya judi online, berbahasa Indonesia.
  Setiap ID **harus diuji embeddability-nya** — sebagian video menonaktifkan embed.
- **±40 komentar** campuran aman dan judi, dari beberapa user palsu dengan profil risiko
  berbeda (ada yang 90%+, ada yang 0%) supaya tabel User Risk punya isi yang bervariasi.
- **Script seed menjalankan setiap komentar lewat layanan ML sungguhan**, sehingga
  `confidence` dan `latency_ms` yang tersimpan adalah angka asli, bukan karangan.
  Ini penting: kalau ada yang memeriksa, datanya konsisten dengan model.
- **`created_at` komentar seed tersebar mundur selama 14 hari**, agar grafik deteksi di
  halaman Overview selalu punya isi meski belum ada pengunjung.
- Semua baris seed diberi `is_seed = true`.

> **Hindari HURUF KAPITAL pada chip contoh dan komentar judi yang di-seed.**
> Pengujian terhadap model sungguhan menunjukkan ia case-sensitive:
> `"situs slot gacor terpercaya minimal deposit 10rb pasti wd"` terdeteksi judi
> (0.9938), sedangkan teks yang persis sama dalam kapital semua **lolos sebagai
> aman** (0.8158). Chip contoh yang ditekan pengunjung lalu tidak terdeteksi akan
> merusak seluruh demo, jadi setiap chip harus diverifikasi lewat layanan ML dulu.
> Lihat keterbatasan yang tercatat di §12.

### Pembersihan data demo

Aplikasi publik yang siapa saja bisa berkomentar akan penuh sampah dalam hitungan minggu,
dan yang melihatnya adalah recruiter.

**Vercel Cron berjalan harian**, menghapus komentar dengan `is_seed = false` yang berumur
lebih dari **3 hari**, beserta user guest yang tidak lagi memiliki komentar.
Data seed tidak pernah tersentuh.

---

## 10. Testing

Proporsional — cukup untuk menjaga hal yang benar-benar bisa rusak, tidak lebih.

**Layanan ML (pytest)**
- `/predict` mengembalikan `judi` untuk sampel spam judol yang diketahui
- `/predict` mengembalikan `aman` untuk komentar wajar yang diketahui
- Teks melebihi 512 byte ditolak dengan 400
- `/health` merespons meski model belum dimuat

**Web (Vitest)**
- Pemetaan label → `is_safe` (titik yang paling mudah terbalik)
- Perhitungan persentase risiko user, termasuk kasus nol komentar
- Validasi panjang byte UTF-8 konsisten dengan versi Python

**E2E (Playwright)** — satu alur kritis: buka watch page → kirim komentar judol →
komentar tidak muncul di daftar publik → nyalakan Moderator's View → komentar muncul
sebagai kartu merah dengan skor.

---

## 11. Deployment

| Bagian | Layanan | Catatan |
|---|---|---|
| Web | Vercel | Auto-deploy dari branch `main` |
| ML | HF Spaces (Docker, CPU basic gratis) | Model ditarik dari Hub saat startup |
| Database | Neon | Auto-suspend & auto-resume |
| Cron | Vercel Cron | Harian |

Variabel lingkungan: `DATABASE_URL`, `ML_SERVICE_URL`, `SESSION_SECRET`, `CRON_SECRET`.

---

## 12. Risiko & Item Terbuka

| Hal | Dampak | Penanganan |
|---|---|---|
| Cold start HF Spaces ±40 detik | Kesan pertama buruk | Banner status + polling; membaca komentar tidak terblokir |
| Video YouTube dihapus/diprivat | Player kosong berbulan-bulan tanpa disadari | Tampilan cadangan "video tidak tersedia"; pilih video dari channel mapan |
| Sebagian video menolak embed | Player gagal | Uji setiap ID sebelum di-seed |
| Tier gratis berubah sewaktu-waktu | Asumsi arsitektur meleset | **Verifikasi halaman pricing Neon, HF Spaces, dan Vercel sebelum implementasi** — informasi ini punya batas waktu |
| Inferensi CPU 1–2 detik | Terasa lambat | Optimistic UI; ekspor ONNX sebagai peningkatan opsional |
| Penyalahgunaan endpoint publik | Biaya & sampah | Rate limit per cookie guest; batas panjang teks |
| **Model case-sensitive** — spam KAPITAL SEMUA lolos | Celah nyata: spam judol asli memang sering ditulis kapital | Terdokumentasi sebagai test karakterisasi di `services/ml/tests/test_api.py`. Seed & chip contoh memakai huruf kecil. **Belum diperbaiki** — lihat catatan di bawah |
| **Model case-sensitive, arah kedua** — komentar wajar huruf kecil yang menyebut judi/judol **tertuduh** | Lebih berbahaya daripada arah pertama: orang mengetik komentar YouTube tanpa kapital, dan semua video yang di-seed bertema judi online | Ditemukan 2026-07-31 saat verifikasi tahap 8. Dikunci sebagai test karakterisasi. **Komentar aman yang di-seed wajib sentence case** — lihat catatan di bawah |
| Repo model HF menaruh file di subfolder | `from_pretrained()` gagal dengan pesan menyesatkan | Ditangani lewat `HF_SUBFOLDER`; disarankan repo HF dirapikan |

### Catatan: normalisasi huruf kecil sebelum inferensi

> **Diperbarui 2026-07-31.** Temuan baru di bawah membalik arah rekomendasi ini.
> Baca sampai habis sebelum memutuskan.

Menurunkan input ke huruf kecil sebelum dikirim ke model akan menutup celah kapital
di atas dan kemungkinan besar menaikkan recall dunia nyata secara signifikan.

Hal itu **sengaja tidak dilakukan** karena metrik yang dipajang (accuracy 0.99701,
FP=0) diukur tanpa normalisasi. Menambahkannya membuat angka yang ditampilkan
berhenti mewakili jalur inferensi yang sebenarnya berjalan.

Bila ingin diterapkan, urutannya harus: ukur ulang pada test set → perbarui angka di
tabel `models` → baru aktifkan normalisasi. Bukan sebaliknya.

**Diukur, bukan dikira.** Eksperimen terkontrol atas 18 komentar bergaya YouTube
Indonesia, tiga strategi normalisasi — dapat dijalankan ulang lewat
`services/ml/experiments/kapitalisasi.py`, hasil di `hasil-kapitalisasi.json`:

| strategi | salah tuduh | spam lolos | total salah |
|---|---|---|---|
| apa adanya | **4/12** | 1/6 | 5/18 |
| `.lower()` | 4/12 | 1/6 | 5/18 |
| sentence case | 0/12 | **4/6** | 4/18 |

Tidak ada strategi yang menolong. `.lower()` tidak mengubah apa pun karena
komentar YouTube asli memang sudah huruf kecil; sentence case menghapus seluruh
salah tuduh tapi dengan meloloskan mayoritas spam.

**Penyebabnya: model memakai jalan pintas.** Satu huruf kapital di awal kalimat
membalik keputusannya untuk teks apa pun — isi teks tidak diubah sedikit pun:

```
"situs slot gacor terpercaya minimal deposit 10rb pasti wd"  -> judi 0.9938
"Situs slot gacor terpercaya minimal deposit 10rb pasti wd"  -> aman 1.0000
"video kayak gini harusnya masuk tv nasional"                -> judi 0.9797
"Video kayak gini harusnya masuk tv nasional"                -> aman 1.0000
```

Contoh terakhir tidak menyebut judi sama sekali. Jadi model tidak belajar
"seperti apa promosi judi", melainkan **"kalimat berawalan huruf besar = aman"**
— *shortcut learning*, karena di data latih komentar wajar ditulis rapi dan spam
tidak. Konsekuensinya: **99.7% berlaku pada distribusi yang kapitalisasinya
mengikuti data latih**; pada komentar yang diketik orang sungguhan salah
tuduhnya sekitar 33%. Keduanya benar, inputnya yang berbeda.

**Keputusan user:** jangan normalisasi, dan pajang kelemahan ini sebagai section
"Keterbatasan Model" di admin dashboard (§7). Latih ulang dengan augmentasi
kapitalisasi tetap terbuka sebagai peningkatan.

Catatan awal yang masih berlaku — kapitalisasi juga membuat komentar wajar
tertuduh:

```
"Terima kasih sudah mengedukasi soal bahaya judol"  -> aman 1.0000
"terima kasih sudah mengedukasi soal bahaya judol"  -> judi 0.9994   ← false positive
"Serem juga ya efek judi online ke keluarga"        -> aman 1.0000
"serem juga ya efek judi online ke keluarga"        -> judi 0.9618   ← false positive
```

Kalimatnya identik; yang berubah hanya satu huruf pertama. Model tampaknya ikut
mempelajari korelasi bentuk — spam ditulis tanpa kapitalisasi, komentar wajar
mengikuti sentence case — sehingga huruf kecil di awal kalimat ikut jadi sinyal.

Konsekuensinya untuk normalisasi huruf kecil: **normalisasi justru akan memperbanyak
false positive**, karena setiap komentar wajar yang menyebut "judi"/"judol" akan
dijatuhkan ke bentuk yang persis memicu tuduhan. Klaim FP=0 yang dipajang di
dashboard akan langsung terbantah oleh aplikasinya sendiri. Rekomendasi sekarang:
**jangan normalisasi** kecuali model dilatih ulang dengan data yang kapitalisasinya
diacak.

Konsekuensi untuk seed (tahap 11), dua aturan yang harus dipenuhi bersamaan:

- komentar **judi** yang di-seed → **huruf kecil**, supaya terdeteksi;
- komentar **aman** yang menyebut judi/judol → **sentence case**, supaya tidak tertuduh.

Setiap komentar seed tetap wajib dijalankan lewat layanan ML sungguhan dan
diperiksa labelnya sebelum masuk database.

**Item yang tadinya terbuka — sudah diputuskan 2026-07-31:**

1. ~~**Daftar video**~~ → 7 video terkirim, ketujuhnya terverifikasi bisa di-embed.
2. ~~**Rate limit**~~ → **10 komentar per jam per tamu**, admin dikecualikan.
   Dihitung dari tabel `comments` satu jam terakhir; penghitung in-memory tidak
   berarti di Vercel karena tiap request bisa jatuh ke instance berbeda.
3. ~~**Normalisasi huruf kecil**~~ → **tidak dinormalisasi.** Diukur, bukan
   dikira — lihat catatan di bawah.
4. **Strategi repo** → repo baru khusus portfolio; repo lama tetap jadi repo
   skripsi. Branch redesign di-push sebagai `main` di repo baru.

---

## 13. Ringkasan Keputusan

| Topik | Keputusan |
|---|---|
| Nama produk | **Byte Filter AI** |
| Tujuan | Karya portfolio, bukan artefak skripsi |
| Frontend | Next.js App Router + TypeScript + Tailwind + shadcn/ui (Radix) |
| Layanan ML | FastAPI di HuggingFace Spaces, stateless |
| Database | Neon Postgres + Drizzle ORM |
| Halaman | Watch page + Admin dashboard. Tanpa landing page, tanpa register publik |
| Identitas | Guest otomatis via cookie; admin lewat login demo (`admin`/`demo123`), bcrypt |
| Rekomendasi | Bisa diklik, mengganti video **dan** komentarnya |
| Video | 6–8 embed YouTube asli, tema bahaya judi online, Indonesia |
| Moderation reveal | Toggle: mati = baris abu-abu ala YouTube, nyala = kartu merah + blur + confidence + latensi |
| Tema | Terang & gelap, default ikut sistem |
| Bahasa | UI Indonesia saja. README bahasa Inggris |
| Admin | Opsi B — sidebar nav, Overview di depan; User Risk berupa tabel |
| Data demo | Cron harian menghapus komentar non-seed berumur >3 hari |
| Versi Streamlit | Diarsipkan di `legacy/streamlit/`, tidak diubah |
| Normalisasi input | **Tidak ada.** Terukur tidak menolong — lihat §12 |
| Keterbatasan model | **Dipajang** sebagai section admin, bukan disembunyikan |
| Rate limit | 10 komentar/jam per tamu, admin dikecualikan |
| Repo | Repo baru khusus portfolio; repo lama tetap repo skripsi |
