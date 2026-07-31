# Handoff — Byte Filter AI

**Untuk:** agent berikutnya yang melanjutkan project ini
**Dari:** sesi 2026-07-30, diperbarui sesi 2026-07-31

---

## MULAI DARI SINI

**Pekerjaan berikutnya: tahap 9 — UI watch page.** Seluruh endpoint yang
dibutuhkannya sudah jadi dan sudah diuji. Rinciannya di §7.

Enam hal yang akan menggigit kalau kamu tidak tahu. Baca ini dulu; sisanya
boleh menyusul.

1. **Modelnya memakai jalan pintas, dan ini menentukan banyak keputusan.**
   Satu huruf kapital di awal kalimat membalik keputusannya untuk teks apa pun.
   Angka 99.7% tidak berlaku pada komentar yang diketik orang sungguhan. **§4.3b.**
2. **Ini bukan Next.js yang mungkin kamu ingat.** `middleware.ts` sudah jadi
   `proxy.ts`, `cookies()` cuma async, `params` sekarang Promise. Baca dokumen
   di `apps/web/node_modules/next/dist/docs/`, jangan mengandalkan ingatan. **§4.5.**
3. **Kalau semua route `/api/*` tiba-tiba 404** — termasuk yang kemarin jalan —
   itu cache `.next` basi, bukan kodenya. `rm -rf apps/web/.next`. **§4.7b.**
4. **Server Component memanggil `db/queries.ts` langsung**, jangan `fetch` ke
   route handler sendiri. Keduanya di proses yang sama.
5. **Standar project ini: jalankan, jangan cuma tulis.** Tiap klaim "selesai" di
   §3 punya bukti dari HTTP sungguhan dengan Postgres dan model nyata. Jangan
   turunkan standarnya — dan jangan mengaku terverifikasi untuk yang cuma ditulis.
6. **`cd` di Bash bertahan antar perintah, dan `cmd | tail` mengembalikan exit
   code `tail`.** Dua-duanya sudah pernah menghasilkan laporan "lolos" palsu di
   project ini. Pakai path absolut, redirect ke file. **§4.9.**

**Rencana deploy layanan ML berubah 2026-07-31** — HF Spaces menjadikan SDK
Docker berbayar. Kalau kamu mengerjakan tahap 13, baca bagian bertanda ⚠️ di §7
lebih dulu; `Dockerfile` yang ada bukan lagi jalur utama.

Perintah verifikasi (dari `apps/web`): `npm test`, `npm run typecheck`.
Dari `services/ml`: `RUN_MODEL_TESTS=1 pytest`.
Keadaan terakhir yang terukur: **tsc bersih · 54 vitest · 40 pytest**, semuanya exit 0.

## Susunan git — baca ini dulu, berubah 2026-07-31

| | |
|---|---|
| **Branch kerja** | `main` → `origin` |
| `origin` | https://github.com/KuzuChis/Youtube-Filter-Byte (repo portfolio, **baru**) |
| `skripsi` | https://github.com/KuzuChis/yt-comment-filter-ai (repo skripsi lama, jangan disentuh) |
| `redesign/portfolio-nextjs` | arsip riwayat penuh 14 commit, **lokal saja** |
| `skripsi-main` | melacak `skripsi/main` |

Repo portfolio dimulai dari nol atas pilihan user: satu commit awal bersih,
riwayat skripsi tidak ikut. Karena itu `redesign/portfolio-nextjs` punya akar
yang **berbeda** dari `main` — jangan pernah di-merge, ia hanya arsip.

Kerjakan semuanya di `main` dan push seperti biasa.

Baca ini sampai habis sebelum menyentuh kode. Ada beberapa jebakan yang sudah
memakan waktu di sesi ini dan tidak akan terlihat dari membaca kode saja.

---

## 1. Apa ini

Membangun ulang aplikasi skripsi (Streamlit) menjadi **karya portfolio**.

Skripsinya **sudah selesai dan sudah dikumpulkan**. Tujuannya bukan lagi
memenuhi syarat akademik, melainkan menarik perhatian recruiter. Kriteria
keberhasilannya berbeda, berurut sesuai bobot:

1. **Bisa diklik dan langsung jalan.** Live demo publik. Ini jauh di atas yang lain.
2. **Terbaca bagus dalam 5 detik.** Tiruan halaman tonton YouTube.
3. **AI-nya terlihat bekerja.** Kelemahan terbesar versi Streamlit: komentar judi
   hilang diam-diam, pengunjung tidak melihat apa pun terjadi.
4. **Kode enak dibaca di GitHub.**

Dokumen desain lengkap (sudah disetujui user):
`docs/superpowers/specs/2026-07-30-byte-filter-ai-portfolio-redesign-design.md`

Daftar tahapan + checklist tugas user: `TAHAPAN.txt`

**Nama produk: Byte Filter AI.** Merujuk ByT5 yang bekerja di tingkat byte —
itulah alasan ia tahan terhadap penyamaran karakter khas spam judol.

---

## 2. Arsitektur

```
Browser ──> Next.js @ Vercel ──> Postgres (Neon)      data
                  └──────────> FastAPI @ HF Spaces    inferensi ByT5
```

Layanan ML **stateless** — tidak mengenal database. Next.js yang memutuskan
apa yang disimpan.

| Keputusan | Alasan singkat |
|---|---|
| Next.js, bukan Vite | Browser hanya bicara ke Next.js → **tidak ada CORS**. Kunci DB tetap di server. |
| FastAPI di HF Spaces | Model 1.1 GB tidak muat di Vercel. Model sudah ada di HF Hub. |
| Neon, bukan Supabase | Supabase free **dijeda setelah ~7 hari idle** dan butuh klik manual — fatal untuk portfolio. Neon bangun sendiri. Fitur Supabase lain memang tidak dipakai. |
| Drizzle ORM | Skema jadi kode TypeScript yang terlihat di repo. |

---

## 3. Status: selesai & terverifikasi

Semua di bawah ini **dijalankan**, bukan sekadar ditulis.

| Tahap | Bukti |
|---|---|
| Arsip Streamlit → `legacy/streamlit/` | Tidak ada baris diubah |
| `.gitignore` diperbaiki | `git check-ignore`: `package.json` lolos, `.env`/`model/` terblokir |
| Layanan ML FastAPI + Dockerfile | **38 pytest lolos, exit 0**, termasuk inferensi ByT5 nyata |
| Next.js 16 + Tailwind v4 + lib inti | **37 vitest lolos + `tsc` bersih**, keduanya exit 0 |
| Skema + migration Drizzle | Diverifikasi via `psql`: 4 tabel, 3 index, enum benar |
| Seed dasar (admin + model) | Angka cocok README skripsi sampai 5 desimal |
| Auth tamu + login admin | Diuji lewat HTTP, termasuk penolakan token palsu |
| **Tahap 8 — 9 route handler** | Diuji lewat HTTP dengan Postgres & model nyata; lihat §3.2 |

### Hasil uji route handlers (curl langsung, 2026-07-31)

| Uji | Hasil |
|---|---|
| `POST /api/comments` komentar judi | 201, tersimpan, `blocked: true` |
| `POST /api/comments` komentar aman | 201, tersimpan, `blocked: false` |
| Teks 600 byte | 400 |
| Teks kosong | 400 |
| Video tidak ada | 404 |
| Body tanpa `videoId`/`text` | 400 |
| `GET .../comments` tanpa reveal | teks komentar terblokir **null** |
| `GET .../comments?reveal=true` | teks + confidence + latensi muncul |
| `/api/admin/*` tanpa login | 401 (keempat endpoint) |
| `/api/admin/*` sesudah login | 200 (keempat endpoint) |
| `/api/cron/cleanup` tanpa token / token salah | 401 |
| Cron: komentar pengunjung >3 hari | terhapus |
| Cron: komentar seed umur 10 hari | **selamat** |
| Cron: tamu tanpa komentar | terhapus |
| Cron: admin | **selamat** |

Ditambah: `tsc` bersih exit 0, **48 vitest** lolos, **40 pytest** lolos.

### Hasil uji auth (curl langsung)

| Uji | Hasil |
|---|---|
| Proxy pasang cookie tamu | `bfai_gid=71afd645`, HTTP 200 |
| Password salah | 401 |
| Username tidak ada | 401, **pesan identik** — anti user-enumeration |
| Login benar | 200 |
| JWT dipalsukan | ditolak |
| Logout | sesi admin hilang, identitas tamu tetap |
| Baris user tamu di DB | **0** — pembuatan malas terbukti |

---

## 4. ⚠️ Jebakan yang sudah memakan waktu

**Baca bagian ini.** Semuanya ditemukan dengan susah payah di sesi ini.

### 4.1 Repo model HF menaruh file di subfolder

File model ada di `Model_ByT5_v1/`, **bukan di root repo HF**. Tanpa
`subfolder=`, transformers gagal dengan pesan yang sangat menyesatkan:
`Unrecognized model ... Should have a model_type key in its config.json`
— padahal `config.json`-nya ada, hanya tidak di tempat yang dicari.

Sudah ditangani lewat env `HF_SUBFOLDER`. Jangan hapus.

### 4.2 `transformers` DIPIN ke `<5` dengan sengaja

Jangan naikkan. Dua alasan:
- Pada 5.x tokenizer ByT5 gagal dimuat (butuh sentencepiece/tiktoken untuk konversi).
- Metrik 0.99701 yang dipajang **diukur dengan 4.x**. Mengubah jalur tokenisasi
  membuat angka di dashboard berhenti mewakili yang benar-benar berjalan.

### 4.3 Model CASE-SENSITIVE — kelemahan nyata

Diuji langsung ke model:

```
"SITUS SLOT GACOR TERPERCAYA MINIMAL DEPOSIT 10RB PASTI WD"  -> aman 0.8158  LOLOS
"situs slot gacor terpercaya minimal deposit 10rb pasti wd"  -> judi 0.9938  kena
"SLOT GACOR HARI INI RTP 98% KLIK LINK PROFIL"               -> aman 0.8415  LOLOS
"slot gacor hari ini rtp 98% klik link profil"               -> judi 0.7222  kena
```

ByT5 bekerja per byte; `S`=0x53 dan `s`=0x73 benar-benar berbeda, dan data
latihnya didominasi huruf kecil. Spam judol asli sering kapital semua, jadi
ini celah nyata.

**Konsekuensi untuk implementasi:** chip contoh dan komentar judi yang di-seed
**wajib huruf kecil**, dan setiap chip harus diverifikasi lewat layanan ML dulu.
Chip yang diklik pengunjung lalu tidak terdeteksi akan merusak seluruh demo.

Dikunci sebagai test karakterisasi di `services/ml/tests/test_api.py`
(kelas `TestKeterbatasanTerdokumentasi`). **Jangan "perbaiki" test itu** dengan
mengubah sampelnya jadi huruf kecil — ia sengaja mendokumentasikan kelemahan.

Normalisasi huruf kecil sebelum inferensi **belum diterapkan** dan itu keputusan
user yang masih terbuka. Kalau diterapkan, urutannya wajib: ukur ulang →
perbarui angka di tabel `models` → baru aktifkan. **Tapi baca §4.3b dulu** —
temuan di sana membalik arah rekomendasinya.

### 4.3b Modelnya memakai jalan pintas: huruf awal kapital = aman

**Ini temuan terpenting di project ini. Baca sampai habis.**

Diukur 2026-07-31 lewat eksperimen terkontrol yang bisa dijalankan ulang:

```bash
# layanan ML harus hidup dulu
python services/ml/experiments/kapitalisasi.py
# hasil tersimpan di services/ml/experiments/hasil-kapitalisasi.json
```

**Satu huruf kapital di awal kalimat membalik keputusan model untuk teks apa
pun** — isi teksnya tidak diubah sedikit pun:

```
"situs slot gacor terpercaya minimal deposit 10rb pasti wd"  -> judi 0.9938
"Situs slot gacor terpercaya minimal deposit 10rb pasti wd"  -> aman 1.0000

"video kayak gini harusnya masuk tv nasional"                -> judi 0.9797
"Video kayak gini harusnya masuk tv nasional"                -> aman 1.0000
```

Perhatikan yang kedua: **tidak ada kata "judi" atau "slot" sama sekali**, tapi
tetap dituduh. Jadi ini bukan soal kata kunci. Diawali spasi tidak mengubah apa
pun; diawali emoji atau `@` menggeser hasilnya juga.

Model tidak belajar "seperti apa promosi judi". Ia belajar **"kalimat berawalan
huruf besar = aman"**, karena di data latihnya komentar wajar ditulis rapi
ber-kapital sedangkan spam tidak. Ini kasus *shortcut learning*.

**18 komentar bergaya YouTube asli, tiga strategi normalisasi:**

| strategi | salah tuduh | spam lolos | total salah |
|---|---|---|---|
| apa adanya | **4/12** | 1/6 | 5/18 |
| `.lower()` | 4/12 | 1/6 | 5/18 |
| sentence case | 0/12 | **4/6** | 4/18 |

Tidak ada yang menolong. `.lower()` tidak mengubah apa-apa karena komentar
aslinya memang sudah huruf kecil; sentence case menghapus semua salah tuduh
tapi dengan meloloskan mayoritas spam.

**Artinya:** angka 99.7% diukur pada distribusi yang kapitalisasinya mengikuti
data latih. Pada komentar yang diketik orang sungguhan — huruf kecil semua —
salah tuduhnya sekitar **33%**. Kedua angka sama-sama benar; inputnya yang
berbeda.

**Keputusan user 2026-07-31:** jangan normalisasi, dan **pajang kelemahan ini**
sebagai panel "Keterbatasan Model" di admin dashboard (tahap 10), memakai angka
dari `hasil-kapitalisasi.json`. Latih ulang dengan augmentasi kapitalisasi tetap
terbuka sebagai peningkatan nanti, tapi butuh sesi training dari user.

### 4.3c Arah kedua kelemahan yang sama (catatan awal, masih berlaku)

Ditemukan 2026-07-31 saat menguji `POST /api/comments`. Bukan cuma spam kapital
yang lolos — komentar **wajar** berhuruf kecil yang menyebut judi/judol justru
**tertuduh**:

```
"Terima kasih sudah mengedukasi soal bahaya judol"  -> aman 1.0000
"terima kasih sudah mengedukasi soal bahaya judol"  -> judi 0.9994   ← false positive
"Serem juga ya efek judi online ke keluarga"        -> aman 1.0000
"serem juga ya efek judi online ke keluarga"        -> judi 0.9618   ← false positive
```

Kalimatnya identik. Yang berubah hanya huruf pertama. Model tampaknya ikut
mempelajari korelasi bentuk — spam ditulis tanpa kapitalisasi, komentar wajar
mengikuti sentence case — sehingga huruf kecil di awal kalimat ikut jadi sinyal.

**Kenapa ini mengancam demo:** orang mengetik komentar YouTube apa adanya, tanpa
huruf besar. Dan ketujuh video yang di-seed bertema bahaya judi online, jadi
komentar wajar yang menyebut "judol" adalah kejadian normal, bukan kasus tepi.
Pengunjung yang menulis "gila sih efek judol ke keluarga" akan melihat
komentarnya disaring — dan menyimpulkan modelnya bodoh.

**Konsekuensi 1 — seed (tahap 11) punya dua aturan sekaligus:**
- komentar **judi** → **huruf kecil**, supaya terdeteksi (§4.3)
- komentar **aman** yang menyebut judi/judol → **sentence case**, supaya tidak tertuduh

**Konsekuensi 2 — normalisasi huruf kecil sekarang justru berbahaya.** Ia akan
menjatuhkan setiap komentar wajar ke bentuk yang persis memicu tuduhan. Klaim
FP=0 yang dipajang di dashboard akan dibantah oleh aplikasinya sendiri.
Rekomendasi berubah jadi: **jangan normalisasi**, kecuali model dilatih ulang
dengan kapitalisasi yang diacak.

Dikunci sebagai test `test_komentar_edukatif_huruf_kecil_kena_false_positive`.

### 4.4 Kabar baik — tapi lebih sempit dari yang dikira sesi lalu

> **Dikoreksi 2026-07-31.** Kesimpulan asli bagian ini ditarik dari sampel yang
> semuanya ber-kapital di awal kalimat, sehingga terbaca lebih menggembirakan
> daripada keadaan sebenarnya. Baca §4.3b lebih dulu.

Yang masih berlaku: komentar edukatif **yang ditulis sentence case** memang
tidak tertuduh meski penuh kata "judi"/"judol".

```
"Terima kasih sudah mengedukasi soal bahaya judol"  -> aman 1.0000
"Serem juga ya efek judi online ke keluarga"        -> aman 1.0000
"Temen gue kena judol sampe jual motor, parah sih"  -> aman 1.0000
```

Yang **tidak** berlaku: klaim "model tidak sekadar mencocokkan kata kunci".
Versi huruf kecil dari dua kalimat pertama justru dituduh judi, dan kalimat
yang sama sekali tidak menyebut judi pun bisa dituduh (§4.3b). Jadi bukti di
atas hanya menunjukkan model tidak terpicu oleh kata kunci **selama huruf
awalnya kapital** — bukan bahwa ia memahami maksud kalimatnya.

Tetap dijaga oleh test `test_komentar_edukatif_tentang_judol_tetap_aman`,
berpasangan dengan `test_komentar_edukatif_huruf_kecil_kena_false_positive`
yang mengunci sisi sebaliknya.

Yang berikut ini berdiri sendiri dan tidak terpengaruh koreksi di atas —
keunggulan byte-level terhadap penyamaran karakter memang terbukti:

```
"sl0t g4c0r m4xwin depo 10rb"                   -> judi 1.0000
"J*D*L online gampang menang, daftar sekarang"  -> judi 0.9999
```

### 4.5 Next.js 16 BERBEDA dari yang mungkin kamu ingat

`apps/web/AGENTS.md` memperingatkan ini dan peringatannya benar. Yang relevan:

- **`middleware.ts` → `proxy.ts`**, fungsi bernama `proxy`, runtime wajib Node.js.
- **`cookies()` dan `headers()` hanya async.** Akses sinkron dihapus total.
- **`params` dan `searchParams` sekarang Promise** di page/layout/route.
- **Turbopack default.** `next lint` dihapus.
- **`revalidateTag` butuh argumen kedua** (profil cacheLife).
- Parallel route wajib punya `default.js`.

Dokumentasi ada di `apps/web/node_modules/next/dist/docs/`. **Baca dari sana**,
jangan mengandalkan ingatan.

### 4.6 Proxy TIDAK BOLEH mengimpor modul berat

`src/lib/session-cookies.ts` sengaja dipisah **tanpa import apa pun**.

Waktu `proxy.ts` mengimpor `session.ts` (yang memuat `jose`), seluruh pustaka
itu terseret ke bundle proxy dan gagal di-resolve. Karena matcher proxy mencakup
semua route, itu **merobohkan seluruh aplikasi** — semua endpoint 500, bukan
cuma auth. Butuh waktu untuk menyadari penyebabnya bukan di route-nya.

Dokumentasi Next 16 juga menyatakan proxy *"is not intended for slow data
fetching"* dan bukan solusi manajemen sesi utuh. Karena itu proxy hanya
memasang cookie; baris `users` dibuat malas oleh route handler.

### 4.7 Install npm yang terputus meninggalkan paket rusak

`jose` sempat cuma punya 18 dari 24 file di disk, menghasilkan
`Module not found: Can't resolve './crypto_key.js'` — sangat membingungkan
karena paketnya *terlihat* terpasang.

Kalau muncul error "Module not found" pada paket yang jelas ada di
`package.json`, **jangan debug kodenya** — jalankan `npm ci` dulu.

### 4.7b Cache `.next` basi membuat SEMUA route `/api/*` balas 404

Terjadi 2026-07-31. Setelah menambah route baru, `/api/videos` balas 404 —
begitu juga `/api/auth/me` yang kemarin jelas-jelas jalan. Halaman `/` tetap
200, jadi server-nya sendiri sehat. Yang gagal hanya route handler, semuanya.

Penyebabnya `.next/` yang tertinggal dari sesi sebelumnya. Perbaikannya:

```bash
rm -rf apps/web/.next && npm run dev
```

Menyesatkan karena gejalanya persis seperti route yang salah tempat, padahal
file-nya sudah benar. Petunjuknya: **route lama ikut 404**. Kalau yang gagal
bukan cuma yang baru, jangan curigai kodenya.

### 4.8 Windows: batas MAX_PATH 260 karakter

Install `torch` gagal di dalam repo karena file lisensinya bersarang sangat
dalam. Venv Python karena itu ada **di luar repo**: `C:\venvs\bfai-ml`.
Docker/Linux tidak terpengaruh.

### 4.9 cwd shell Bash bertahan antar perintah

`cd` di satu perintah mengubah cwd untuk perintah berikutnya. Di sesi ini itu
menyebabkan `npm install` dan `tsc` jalan di folder Python — menghasilkan
**verifikasi palsu** ("TypeScript bersih" padahal tidak ada file TS di sana).
**Pakai path absolut**, dan pastikan `pwd` sebelum memverifikasi apa pun.

Terkait: `cmd | tail` mengembalikan exit code `tail`, bukan `cmd`. Pakai
`${PIPESTATUS[0]}` atau redirect ke file. Ini juga sempat menghasilkan laporan
"lolos" padahal test gagal.

---

## 5. Lingkungan pengembangan

| Hal | Nilai |
|---|---|
| Node / npm | v24.18.0 / 11.16.0 |
| Python (venv) | `C:\venvs\bfai-ml` — **di luar repo**, lihat §4.8 |
| Postgres lokal | Docker, `localhost:5433`, `bfai:bfai@bfai` |
| Next.js dev | `localhost:3000` |
| Layanan ML dev | `localhost:8000` |
| `.env.local` | Sudah dibuat di `apps/web/`, secret acak sudah terisi, gitignored |

### Kalau melanjutkan dari mesin lain (Claude Code web / HP / laptop lain)

Repo sudah lengkap di GitHub, jadi **kode dan dokumen bisa dikerjakan dari mana
saja**. Yang **tidak** ikut pindah:

| | Sebabnya |
|---|---|
| Postgres di `localhost:5433` | container Docker lokal |
| Model ByT5 sungguhan | venv di `C:\venvs\bfai-ml`, di luar repo |
| `.env.local` | gitignored — semua secret ada di sana |

Akibatnya di lingkungan cloud kamu **tidak bisa** menjalankan verifikasi lewat
HTTP dengan database dan model nyata — dan itulah standar yang dipakai seluruh
project ini (lihat tabel bukti di §3). Merancang, menulis kode, dan memperbarui
dokumen tetap bisa; **jangan mengaku "terverifikasi" untuk apa pun yang hanya
ditulis tanpa dijalankan.**

Untuk menghidupkan ulang lingkungan penuh di mesin baru: `docker compose up -d`,
buat `.env.local` dari `.env.example`, `npm ci`, `npm run db:migrate`,
`npm run db:seed`, lalu venv Python terpisah untuk `services/ml/`.

**Status saat handoff:** container `bfai-postgres` **masih berjalan**. Isinya
sudah dibersihkan dari data uji tahap 8 — tersisa user `admin` dan baris model;
tabel `videos` dan `comments` kosong, siap untuk seed tahap 11.

Kalau Docker Desktop baru dinyalakan ulang, container-nya hilang tapi
volume `yt-comment-filter-ai_bfai-pgdata` bertahan — `docker compose up -d`
mengembalikan datanya utuh, migration tidak perlu diulang.

### Perintah

```bash
# Database (dari root repo)
docker compose up -d          # jalankan
docker compose down -v        # hentikan + hapus data

# Web (dari apps/web)
npm run dev
npm test                      # vitest
npm run typecheck
npm run db:generate           # buat SQL migration dari schema.ts
npm run db:migrate            # terapkan
npm run db:seed               # admin + baris model
npm run db:studio

# Layanan ML (dari services/ml)
C:/venvs/bfai-ml/Scripts/python.exe -m uvicorn main:app --reload --port 8000
C:/venvs/bfai-ml/Scripts/python.exe -m pytest
RUN_MODEL_TESTS=1 C:/venvs/bfai-ml/Scripts/python.exe -m pytest   # + inferensi nyata
```

---

## 6. Peta file

```
services/ml/
  predictor.py        Predictor: pemuatan latar belakang, validasi, inferensi
  main.py             GET /health, POST /predict
  Dockerfile          HF Spaces; model di-cache saat BUILD demi cold start
  README.md           sekaligus kartu HF Space (punya frontmatter YAML)
  tests/              38 test

apps/web/src/
  proxy.ts            HANYA pasang cookie tamu. Jangan tambah import berat.
  db/schema.ts        users, videos, models, comments
  db/index.ts         pilih driver otomatis: neon-http vs node-postgres
  db/seed.ts          admin + baris model (angka terverifikasi)
  lib/session-cookies.ts  TANPA import — dipakai proxy. Lihat §4.6
  lib/session.ts      JWT (jose). Jangan diimpor dari proxy.
  lib/auth.ts         getViewer, getOrCreateGuestUser, bcrypt
  lib/ml.ts           klien layanan ML, penanganan 503 cold start
  lib/validation.ts   batas 512 byte — cermin validate_text() di Python
  lib/risk.ts         persen risiko + SAFE/WARNING/DANGEROUS
  lib/api.ts          helper HTTP murni, TANPA import. isCronAuthorized dll
  lib/guards.ts       requireAdmin — dipisah karena butuh database
  lib/comments.ts     bentuk komentar untuk browser + aturan reveal
  db/queries.ts       SELURUH akses database ada di sini
  app/api/auth/       login, logout, me
  app/api/videos/     daftar video + komentar per video
  app/api/comments/   POST kirim komentar
  app/api/ml/health/  status cold start
  app/api/admin/      overview, models, users, check-text — semua 401 tanpa admin
  app/api/cron/       cleanup harian (jadwal di vercel.json)

legacy/streamlit/     ARSIP SKRIPSI — jangan diubah sama sekali
```

---

## 7. Langkah berikutnya, berurut

### Tahap 8 — Route handlers ✅ *selesai*

Kesembilan endpoint jalan dan sudah diuji lewat HTTP (tabel di §3). Yang perlu
diketahui sebelum membangun UI di atasnya:

- **`db/queries.ts` adalah satu-satunya tempat query database.** Route handler
  memanggilnya, dan Server Component **juga** harus memanggilnya langsung —
  jangan `fetch` ke route handler sendiri. Keduanya jalan di proses yang sama,
  jadi itu cuma menambah satu lompatan HTTP ke diri sendiri.
- **Kontrak reveal**: tanpa `?reveal=true`, `text` komentar terblokir bernilai
  `null` dan `moderation` juga `null` — bukan sekadar disembunyikan lewat CSS.
  Jadi baris abu-abu "Tampilkan" **tidak punya teksnya**; kalau ingin membuka
  satu komentar, ambil ulang daftarnya dengan `reveal=true`. Ini disengaja:
  kalau teksnya tetap dikirim, mematikan toggle jadi tidak berarti apa-apa.
  Field `counts` selalu terisi, jadi jumlah komentar tersaring tetap bisa
  ditampilkan meski toggle mati.
- **Komentar judi tetap disimpan**, hanya tampilannya yang disaring — kalau
  dibuang, admin dashboard tidak punya apa-apa untuk ditampilkan.
- **ML mati → `POST /api/comments` balas 503** dan komentarnya **tidak**
  disimpan. Karena itu composer wajib dinonaktifkan saat banner cold start
  muncul; kalau tidak, pengunjung kehilangan apa yang sudah diketiknya.
- Baris user tamu baru dibuat **sesudah** inferensi berhasil, jadi kegagalan ML
  tidak meninggalkan user kosong.

- **Rate limit sudah ada**: 10 komentar per jam per tamu, admin dikecualikan,
  balasan 429 dengan pesan yang menjelaskan kenapa. Dihitung dari tabel
  `comments` 1 jam terakhir, bukan dari memori proses — di Vercel tiap request
  bisa jatuh ke instance berbeda. Diuji lewat HTTP di keempat sisinya: 10 → 429,
  9 → 201, komentar berumur >1 jam tidak dihitung, admin dengan 12 komentar
  tetap 201. Keterbatasan yang diketahui: hanya komentar yang **berhasil**
  tersimpan yang terhitung, percobaan yang gagal di layanan ML tidak dibatasi.

### Tahap 9 — UI watch page (bintang utama) *(berikutnya)*

Layout YouTube: player + meta kiri, sidebar rekomendasi kanan, komentar di bawah.

**Moderator's View** — sudah disetujui user lewat mockup, dua keadaan satu toggle:
- **Mati (default):** komentar terblokir menyusut jadi satu baris abu-abu,
  `🛡️ Komentar disembunyikan oleh sistem moderasi · Tampilkan`
- **Nyala:** kartu bergaris merah kiri, teks diblur (klik untuk buka), badge
  `⚠ JUDI 99.7%` + waktu inferensi. Komentar aman dapat badge hijau.

Preferensi toggle disimpan di localStorage.

Tema terang & gelap (`next-themes`, default ikut sistem). Palet ada di spec §7.

Banner cold start: cek `/api/ml/health` saat mount; kalau `model_loaded` false,
tampilkan "Membangunkan model AI… ±40 detik" dan nonaktifkan input dengan
penjelasan. **Membaca komentar tidak boleh bergantung pada layanan ML.**

> Catatan: mockup yang disetujui user tersimpan di
> `.superpowers/brainstorm/*/content/*.html` (gitignored). Buka di browser
> untuk melihat rancangan visual yang sudah disepakati.

### Tahap 10 — Admin dashboard

Opsi B (dipilih user): sidebar nav, **Overview di depan**.
- Overview: 4 kartu angka + grafik batang 14 hari + user paling berisiko
- Model Evaluation: metrik + heatmap confusion matrix **dari database**
- User Risk: **tabel** bisa dicari & disortir (bukan tumpukan kartu)
- Check Text: textarea + chip contoh
- **Keterbatasan Model** — section baru, diputuskan user 2026-07-31.
  Memajang §4.3b apa adanya: tabel tiga strategi normalisasi, probe byte
  pertama, dan penjelasan shortcut learning. Angkanya **wajib** dibaca dari
  `services/ml/experiments/hasil-kapitalisasi.json` (hasil pengukuran nyata),
  jangan diketik ulang — begitu dihafal, ia akan menyimpang dari model.
  Section ini yang mengubah kelemahan terbesar jadi bagian paling meyakinkan;
  jangan diperhalus jadi basa-basi.

### Tahap 11 — Seed konten

**Video sudah diverifikasi bisa di-embed** (oEmbed 200, 2026-07-30):

| # | Video ID | Channel | Judul |
|---|---|---|---|
| 1 | `PpU1Rxqka5s` | Ferry Irwandi | Bukan Hanya Adiksi yang Membuat Sulit Berhenti Judi ! |
| 2 | `HQ8wKKeVMc4` | Neuron | Kenapa Kita Bisa Ketagihan Judi? |
| 3 | `ng1zfvFFm4s` | CNN Indonesia | Bahaya Judi Online: Dirancang Membuat Pemain Kecanduan |
| 4 | `UbdzEsJCB8A` | MALAKA | Malaka Cinematic Podcast: RS Untuk Pecandu Judol |
| 5 | `K7Dka1s8Bek` | Pertajam Pola Pikir | KENAPA ORANG SULIT BERHENTI BERJUDI? - penjelasan psikolog |
| 6 | `MsuHPBsiPok` | CURHAT BANG Denny Sumargo | SELAMA INI KALIAN SEMUA DI TIPU, MENANG JUDI ITU CUMAN SETINGAN |
| 7 | `kM99uBssHvQ` | tvOneNews | Fakta Mengejutkan dari Judi Online, Ada yang Mengatur? |

Sumber asli: `docs/daftar-video-youtube.txt`.
Thumbnail: `https://i.ytimg.com/vi/<id>/mqdefault.jpg` — tidak perlu disimpan.

Aturan seed komentar:
- **±40 komentar, dijalankan lewat layanan ML sungguhan** supaya `confidence`
  dan `latency_ms` yang tersimpan asli, bukan karangan.
- **`created_at` disebar mundur 14 hari** — kalau tidak, grafik Overview kosong
  karena cron menghapus komentar non-seed berumur >3 hari.
- Semua `is_seed = true`.
- **Dua aturan kapitalisasi yang harus dipenuhi bersamaan:**
  - komentar **judi** → **huruf kecil**, kalau kapital ia lolos (§4.3)
  - komentar **aman** yang menyebut judi/judol → **sentence case**, kalau huruf
    kecil ia justru tertuduh (§4.3b)
  - setiap komentar tetap wajib dicek labelnya lewat layanan ML sebelum masuk
- Profil risiko user bervariasi (ada 90%+, ada 0%) supaya tabel User Risk berisi.

Cron sudah jadi dan teruji di tahap 8 — tinggal dipakai, tidak perlu ditulis lagi.

### ⚠️ Tahap 13 — rencana deploy layanan ML BERUBAH (2026-07-31)

**HuggingFace mengubah kebijakan tier gratisnya.** SDK **Docker** — yang selama
ini jadi dasar seluruh rencana — sekarang **berbayar** (butuh PRO untuk akun
personal). Diverifikasi langsung ke halaman pricing HF dan forum komunitas,
bukan dari ingatan; ada keluhan komunitas resmi soal perubahan ini.

Ini persis risiko yang tercatat di spec §12 *"tier gratis berubah sewaktu-waktu"*.
`services/ml/Dockerfile` **tidak terbuang** — ia tetap dipakai kalau nanti pindah
ke Cloud Run atau HF PRO.

**Yang dilihat user di layar (2026-07-31):** SDK **Gradio bisa dipilih tanpa
label Paid**, sementara Docker berlabel Paid. Forum HF menyebut keduanya kena,
jadi **ini perlu dikonfirmasi ulang saat benar-benar membuat Space** — mungkin
berbeda per akun atau kebijakannya masih bergerak.

**Rencana yang dipilih: bungkus layanan ML sebagai Gradio SDK Space.**

Yang membuat ini masuk akal: Gradio berjalan **di atas FastAPI**. Aplikasi
Gradio punya atribut `.app` berisi instance FastAPI-nya, sehingga `/health` dan
`/predict` yang sudah ada bisa dipasang apa adanya tanpa ditulis ulang. Bonusnya
halaman Space-nya sendiri jadi UI demo gratis.

**Belum diverifikasi sama sekali** — ini rencana, bukan sesuatu yang sudah jalan.
Yang harus dicek saat mengerjakannya:
- apakah `main.py` bisa dipakai ulang utuh, atau perlu `app.py` pembungkus
- apakah HF Spaces Gradio mengizinkan route FastAPI kustom di root
- port: Gradio Space memakai 7860, sama seperti rencana Docker
- model 1.1 GB diunduh saat runtime (bukan saat build seperti di Dockerfile),
  jadi **cold start akan lebih lama** dari perkiraan ±40 detik. Banner cold start
  di tahap 9 jadi makin penting.

**Kalau ternyata Gradio juga berbayar**, urutan cadangannya:

| Opsi | Ongkos | Rework |
|---|---|---|
| **Google Cloud Run** | Gratis dalam kuota (2 juta request/bulan), **wajib pasang kartu** | Kecil — Dockerfile hampir bisa dipakai langsung, tinggal ubah port |
| **HF PRO** | $9/bulan | **Nol** — rencana Docker semula jalan apa adanya |
| ~~Render free~~ | Gratis | **Tidak layak**: RAM 512 MB, torch + ByT5 hampir pasti tidak muat |

### Tahap 12 & 14

**12 — E2E Playwright.** Satu alur kritis saja: buka watch page → kirim komentar
judol → tidak muncul di daftar publik → nyalakan Moderator's View → muncul
sebagai kartu merah berskor.

**14 — README bahasa Inggris + screenshot.** README akar sudah ditulis ulang
2026-07-31 (sebelumnya masih README skripsi Streamlit, menyesatkan di halaman
depan repo portfolio). Yang sekarang ada versi sementara bertanda *work in
progress*; tahap 14 menggantinya dengan versi final beserta screenshot dan
tautan demo. Isinya sudah memuat temuan shortcut learning — jangan dihapus saat
menulis ulang, itu bagian terkuatnya.

---

## 8. Yang hanya bisa dikerjakan user

Detail lengkap ada di `TAHAPAN.txt` bagian D. Ringkasnya:

| | Status |
|---|---|
| Nyalakan Docker Desktop | ✅ selesai |
| Kirim daftar video | ✅ selesai, 7 video terverifikasi |
| Putuskan normalisasi huruf kecil | ✅ **tidak dinormalisasi**, kelemahan dipajang (§4.3b) |
| Putuskan rate limit | ✅ **10/jam per tamu**, sudah diimplementasikan |
| Putuskan strategi repo | ✅ **repo baru khusus portfolio** |
| Buat repo GitHub baru + izin push | ✅ selesai — lihat susunan git di atas |
| Cek pricing HF Spaces | ✅ **Docker jadi berbayar** — rencana berubah, lihat tahap 13 |
| Akun **Neon** → `DATABASE_URL` | ⬜ belum |
| **HF Space** — sekarang lewat **SDK Gradio**, bukan Docker | ⬜ belum |
| Akun **Vercel**, root dir `apps/web` | ⬜ belum |
| Cek sendiri halaman pricing ketiganya | ⬜ belum |
| Rapikan repo model HF (disarankan) | ⬜ belum |

**Jangan push tanpa diminta.** Rencana yang disepakati: repo lama tetap jadi
repo skripsi tanpa disentuh; branch ini di-push sebagai `main` di repo baru,
riwayat commit ikut terbawa.

---

## 9. Yang belum diverifikasi

Jujur soal batas pengetahuan sesi ini:

- **HF Spaces sudah dicek: Docker SDK berbayar.** Rencana berubah ke Gradio SDK,
  tapi itu pun belum dicoba. Lihat tahap 13. **Neon dan Vercel belum dicek** —
  jangan asumsikan keduanya masih gratis, pelajaran dari HF baru saja terjadi.
- **Dockerfile layanan ML belum pernah di-build.** Ia menarik model saat build;
  ini belum dijalankan sekali pun. Sekarang jadi jalur cadangan (Cloud Run /
  HF PRO), bukan jalur utama.
- **Pembungkus Gradio belum ada dan belum diuji.** Dugaan bahwa route FastAPI
  bisa dipasang di Gradio Space masuk akal secara teknis, tapi tetap dugaan.
- **Angka cold start ±40 detik adalah perkiraan**, belum diukur di HF Spaces.
- **Latensi inferensi**: 0.4–2.4 detik terukur di CPU lokal. HF Spaces gratis
  bisa berbeda.
