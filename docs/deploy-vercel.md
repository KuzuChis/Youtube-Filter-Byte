# Deploy ke Vercel — tahap 13, langkah demi langkah

**Ditulis:** 2026-08-04 (sesi ketujuh)
**Status: ✅ SUDAH DIKERJAKAN 2026-08-04.** Live di
**https://byte-filter-ai.vercel.app** · project `antonius2/byte-filter-ai` ·
region **iad1** (us-east-1, sama dengan Neon).

> ## ⚠️ Yang benar-benar terjadi berbeda dari langkah 2–3 di bawah
>
> **Pemasangan GitHub App Vercel GAGAL, dan sampai sekarang belum beres.**
> `github.com/apps/vercel/installations/new/permissions` membalas **404**
> berulang kali; halaman aplikasinya sendiri (`github.com/apps/vercel`) terbuka
> normal, tapi begitu **Install** ditekan, GitHub melempar ke URL 404 itu.
> `github.com/settings/installations` memastikan Vercel **tidak pernah
> terpasang** — yang ada di sana hanya Cloudflare Workers and Pages dan Netlify.
> Penyebabnya tidak diketahui.
>
> **Jalan keluarnya: deploy lewat CLI, tanpa integrasi Git sama sekali.** Itu
> yang dipakai dan yang berhasil:
>
> ```bash
> npx vercel login dragonnest063@gmail.com     # device code, buka email
> cd apps/web && npx vercel link --project byte-filter-ai --yes
> # isi enam env var di dashboard
> npx vercel --prod
> ```
>
> **Konsekuensi yang harus diingat: TIDAK ADA deploy otomatis.** `git push`
> tidak memicu apa pun. Setiap pembaruan harus dijalankan manual:
>
> ```bash
> cd apps/web && npx vercel --prod
> ```
>
> Kalau suatu saat GitHub App-nya berhasil dipasang, project ini bisa
> disambungkan ke repo **tanpa dibuat ulang** — dan saat itu setelan
> **Root Directory = `apps/web`** wajib diisi di dashboard, karena deploy CLI
> tidak memerlukannya sehingga nilainya belum pernah diset.
>
> Dua efek samping `vercel link` yang perlu diketahui:
> 1. Ia **menambahkan `VERCEL_OIDC_TOKEN` ke `.env.local`.** Nilai lain tidak
>    tersentuh, dan variabel itu tidak dipakai kode kita — aman dibiarkan.
> 2. Ia menambahkan `.vercel` dan `.env*` ke `.gitignore`, **keduanya duplikat**
>    dari baris yang sudah ada. Sudah dikembalikan; jangan biarkan masuk lagi,
>    karena `.env*` di akhir berkas mengancam pengecualian `!.env.example`.

Panduan ini untuk **Antonius**, bukan untuk agent: hampir semuanya butuh login ke
akun yang hanya kamu punya.

Yang sudah siap sebelum kamu mulai:

| | |
|---|---|
| Kode di GitHub | ✅ ter-push sampai `1ca8761` di `main` |
| Space ML | ✅ `RUNNING` di ZeroGPU, `https://antonius38-byte-filter-ai.hf.space` |
| Neon | ✅ project `byte-filter-ai`, region **AWS us-east-1**, skema sudah dimigrasi |
| `vercel.json` | ✅ sudah ada di `apps/web/`, cron sudah terdeklarasi |
| Aplikasi | ✅ tahap 9–12 selesai: halaman tonton, admin dashboard, 190 unit test, 5 E2E |

Yang **belum** ada: akun Vercel. Itu langkah 2.

> **Label tombol di Vercel berubah dari waktu ke waktu.** Kalau tulisannya tidak
> persis sama dengan panduan ini, cari yang maknanya sama — urutan langkahnya
> yang penting, bukan kata-katanya.

**Perkiraan waktu:** ±40 menit, dan yang paling lama bukan Vercel-nya melainkan
langkah 7 (mengisi database produksi, ±1 menit inferensi × 40 komentar).

---

## Langkah 1 — Siapkan empat nilai rahasia

Kumpulkan keempatnya dulu di satu tempat (Notepad, lalu hapus). Kalau
mengumpulkannya sambil mengisi form Vercel, satu tab yang tertutup berarti mulai
dari awal.

### 1a. `DATABASE_URL` — dari Neon

1. Buka [console.neon.tech](https://console.neon.tech) → project **byte-filter-ai**
2. Cari **Connection string** di dashboard
3. **Pilih yang bertanda "Pooled connection"** — bukan yang langsung
4. Salin utuh, termasuk `?sslmode=require` di ujungnya

Bentuknya:
```
postgresql://USER:PASSWORD@ep-xxxx-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require
```

> **Kenapa pooled:** Vercel menjalankan tiap request di instance yang bisa
> berbeda-beda. Endpoint non-pooled akan kehabisan koneksi begitu ada beberapa
> pengunjung sekaligus. Kode kita memakai driver HTTP Neon (`src/db/index.ts`
> memilihnya otomatis dari bentuk URL-nya), tapi endpoint pooled tetap pilihan
> yang benar.

### 1b. `SESSION_SECRET` — bangkitkan sendiri

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

64 karakter hex. **Jangan pakai nilai yang sama dengan `.env.local`-mu** — kalau
kunci lokal bocor suatu hari, sesi produksi tidak ikut jatuh.

### 1c. `CRON_SECRET` — bangkitkan sendiri, berbeda dari 1b

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Jalankan lagi, ambil nilai yang berbeda.

### 1d. `ML_API_KEY` — dari Space HF

Nilainya **harus sama persis** dengan Secret `ML_API_KEY` di Space-mu.

1. Buka [huggingface.co/spaces/Antonius38/byte-filter-ai/settings](https://huggingface.co/spaces/Antonius38/byte-filter-ai/settings)
2. Bagian **Variables and secrets** → cari `ML_API_KEY`
3. Nilainya tidak bisa dibaca lagi setelah disimpan. Kalau kamu tidak
   menyimpannya: **buat nilai baru**, timpa di Space, lalu pakai nilai baru itu
   juga di Vercel. Keduanya harus cocok.

> **Kalau ini salah, gejalanya menipu.** Komentar pengunjung tetap jalan —
> jalur itu memanggil Space langsung dari browser dan tidak lewat kunci ini.
> Yang mati sendirian adalah **admin Check Text**, dan kamu baru sadar saat
> membuka `/admin/check-text`.

---

## Langkah 2 — Buat akun Vercel dari nol

### 2a. Daftar lewat GitHub, bukan lewat email

Buka [vercel.com/signup](https://vercel.com/signup).

Ada beberapa pilihan cara mendaftar. **Pilih "Continue with GitHub".**

Alasannya bukan kepraktisan: Vercel perlu izin membaca repo-mu untuk bisa
mendeploy, dan mendaftar lewat GitHub menyelesaikan pendaftaran dan izin itu
sekaligus. Mendaftar lewat email berarti kamu harus menyambungkan GitHub secara
terpisah nanti, dan di situ orang sering tersangkut.

Login ke akun GitHub **KuzuChis** kalau belum. Lalu GitHub menampilkan layar
**Authorize Vercel** — tekan tombol otorisasinya. Ini baru izin tingkat akun;
pemilihan repo terjadi di langkah 2d.

### 2b. Pilih scope PERSONAL, jangan buat Team

Vercel akan menanyakan nama/username untuk ruang kerjamu.

**Isi sebagai akun personal.** Kalau di layar itu ada pilihan seperti *"Create a
Team"* atau *"I'm working with a team"* — **jangan dipilih.**

> **Ini jebakan yang paling mahal di seluruh proses ini.** Team di Vercel adalah
> fitur berbayar (Pro). Kalau project-nya dibuat di dalam Team, kamu akan
> diminta kartu, dan batasan user yang mengikat di project ini adalah **tanpa
> biaya apa pun, tanpa kartu**. Hobby hanya berlaku untuk akun personal.

Kalau nanti ternyata sudah membuat Team: project-nya bisa dipindahkan, tapi jauh
lebih mudah membuat ulang project di scope personal (kode dan database tidak
ikut hilang — Vercel hanya membangun dari GitHub).

### 2c. Pilih Hobby, dan lewati tawaran Pro

Saat ditanya paket, pilih **Hobby**.

- **Hobby tidak meminta kartu kredit.** Kalau ada layar yang meminta nomor
  kartu, kamu berada di alur yang salah — mundur dan pilih Hobby.
- Kalau ada tawaran **"Start Pro Trial"** / *"Try Pro for free"*, **lewati.**
  Trial berujung pada penagihan, dan Hobby sudah cukup untuk seluruh project ini.
- Vercel mungkin menanyakan beberapa hal onboarding (dari mana kamu tahu Vercel,
  dan sebagainya). Jawab apa saja; tidak berpengaruh.
- Kalau Vercel menawarkan **membuat project dari template** ("Deploy a
  template"), **lewati juga.** Kita akan mengimpor repo yang sudah ada.

Cek email dari Vercel kalau diminta verifikasi, lalu klik tautannya.

### 2d. Beri Vercel akses ke repo — hanya satu repo

Pada satu titik Vercel akan meminta memasang **GitHub App**-nya. Di layar GitHub
yang muncul:

1. Pilih akun **KuzuChis** (akun personal, bukan organization)
2. Pilih **Only select repositories** — bukan *All repositories*
3. Pilih **`Youtube-Filter-Byte`**
4. **Install**

> **Jangan pilih repo `yt-comment-filter-ai`.** Itu repo skripsimu, dan tidak
> boleh disentuh.

Kalau layar ini tidak muncul sekarang, tidak masalah — ia akan muncul di
langkah 3 saat repo-nya tidak ketemu. Cara membukanya manual ada di sana.

### 2e. Pastikan kamu di akun yang benar

Sebelum lanjut, lihat pojok kiri atas dashboard Vercel. Nama yang tampil harus
**akun personalmu**, bukan nama sebuah Team. Kalau yang tampil nama Team,
gantilah lewat pemilih scope di situ sebelum membuat project.

---

## Langkah 3 — Import repo jadi project

1. Di dashboard Vercel: **Add New → Project**
2. Cari repo **`Youtube-Filter-Byte`** → **Import**

Kalau repo tidak muncul dalam daftar:

- Tekan **Adjust GitHub App Permissions** (atau *Configure GitHub App*), lalu
  ulangi langkah 2d.
- Atau buka langsung
  [github.com/settings/installations](https://github.com/settings/installations)
  → **Vercel** → **Configure** → tambahkan repo-nya.

> **Vercel Hobby tidak bisa terhubung ke repo milik GitHub organization.** Repo
> ini ada di akun pribadimu, jadi aman — tapi itulah sebabnya langkah 2d meminta
> kamu memilih akun personal.

**Jangan tekan Deploy dulu.** Ada dua hal yang harus diatur lebih dahulu, dan
keduanya lebih sulit diperbaiki setelah deploy pertama.

---

## Langkah 4 — Root Directory: `apps/web`

Ini bagian yang paling sering salah, dan kalau salah build-nya gagal dengan pesan
yang tidak menyebut sebabnya.

Di layar konfigurasi import, buka **Root Directory** → isi:

```
apps/web
```

Repo ini berisi tiga hal: `apps/web` (Next.js), `services/ml` (Python), dan
`legacy/streamlit` (arsip skripsi). Tanpa Root Directory, Vercel melihat akar
repo yang **tidak punya `package.json`** dan menyerah.

Sesudah itu **Framework Preset** harus berubah sendiri menjadi **Next.js**. Kalau
tidak, Root Directory-nya belum benar — periksa ejaannya.

Biarkan Build Command, Output Directory, dan Install Command **kosong/otomatis**.
Vercel sudah tahu cara membangun Next.js, dan `apps/web` punya
`package-lock.json` sendiri sehingga `npm ci` jalan apa adanya.

---

## Langkah 5 — Enam Environment Variables

Masih di layar yang sama, buka **Environment Variables**. Isi keenamnya. Untuk
tiap baris, pastikan **ketiga** environment tercentang (Production, Preview,
Development).

| Name | Value | Catatan |
|---|---|---|
| `DATABASE_URL` | connection string pooled dari 1a | |
| `ML_SERVICE_URL` | `https://antonius38-byte-filter-ai.hf.space/api` | **WAJIB berakhiran `/api`** |
| `NEXT_PUBLIC_ML_SPACE_URL` | `https://antonius38-byte-filter-ai.hf.space` | **TANPA `/api`** |
| `ML_API_KEY` | nilai dari 1d | |
| `SESSION_SECRET` | hex dari 1b | |
| `CRON_SECRET` | hex dari 1c | |

### Dua URL yang mirip tapi berbeda, dan kenapa

Ini bukan duplikasi yang bisa disederhanakan — keduanya jalur yang berbeda
sifatnya, dan seluruh rancangan project ini bergantung pada perbedaannya:

- **`ML_SERVICE_URL`** dipakai **server** (`src/lib/ml.ts`). Panggilan dari sini
  tidak membawa identitas pengunjung, jadi yang terpotong adalah kuota **Space** —
  satu jatah untuk seluruh dunia. Hanya admin Check Text dan skrip seed yang
  boleh memakainya. Berakhiran `/api` karena di Space, Gradio memegang root dan
  FastAPI dipasang sebagai sub-aplikasi di `/api`.
- **`NEXT_PUBLIC_ML_SPACE_URL`** dipakai **browser pengunjung**
  (`src/lib/ml-client.ts`, lewat `@gradio/client`). Tanpa `/api` karena
  `@gradio/client` bicara ke root Space. `NEXT_PUBLIC_` memang berarti nilainya
  terbaca di browser, dan itu disengaja: justru browser pengunjung yang harus
  memanggil model, supaya kuota ZeroGPU dihitung **per pengunjung** dan bukan
  menumpuk jadi satu jatah.

Menukar keduanya membuat aplikasi tampak jalan, lalu tumbang begitu pengunjung
kedua datang.

---

## Langkah 6 — Deploy

Tekan **Deploy**. Build pertama ±2–4 menit.

Kalau gagal, buka log dan cocokkan dengan tabel ini:

| Pesan di log | Sebabnya |
|---|---|
| `No package.json found` / `Could not detect framework` | Root Directory bukan `apps/web` (langkah 4) |
| `DATABASE_URL belum di-set` | env var belum tercentang untuk environment yang sedang dibangun (langkah 5) |
| `Module not found` pada paket yang jelas ada | lockfile tidak ikut ter-push. Cek `git status` lokal |
| Build lolos tapi halaman 500 | hampir selalu `DATABASE_URL` — lanjut ke langkah 7 |

Sesudah hijau kamu dapat URL seperti `https://youtube-filter-byte.vercel.app`.
**Simpan URL itu**, README tahap 14 memerlukannya.

---

## Langkah 7 — ⚠️ Isi database produksi (jangan dilewati)

**Halaman live-mu hampir pasti masih kosong sekarang.** Neon baru berisi tabel,
user admin, dan satu baris model — **7 video dan 40 komentar seed ada di Postgres
lokal, bukan di Neon.** Tanpa langkah ini, pengunjung melihat halaman tonton tanpa
video dan admin dashboard tanpa data.

Periksa dulu, dari browser:

```
https://<url-mu>.vercel.app/api/videos
```

Kalau jawabannya `{"videos":[]}` — kosong, dan langkah ini wajib.

### 7a. Buat `apps/web/.env.neon`

Berkas baru, **bukan** `.env.local`. Ia sudah otomatis diabaikan git.

```
DATABASE_URL="postgresql://...ep-xxxx-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require"
ML_SERVICE_URL="http://localhost:7860/api"
ML_API_KEY=""
```

Tiga hal yang disengaja di situ:

1. **Berkas terpisah, bukan menukar `.env.local`.** Kalau URL Neon ditempelkan ke
   `.env.local` lalu lupa dikembalikan, `npm run dev` berikutnya menulis ke
   database produksi tanpa satu pun peringatan.
2. **`ML_SERVICE_URL` menunjuk LOKAL.** Seed komentar menjalankan **40 inferensi**
   lewat jalur server. Empat puluh panggilan ke Space akan menghabiskan kuota GPU
   Space untuk seluruh dunia. Model lokal adalah model yang sama, jadi hasilnya
   identik — dan gratis.
3. `ML_API_KEY` dikosongkan karena layanan lokalmu tidak memakainya.

### 7b. Nyalakan layanan ML lokal

Harus `app.py`, bukan uvicorn.

```bash
cd services/ml && C:/venvs/bfai-ml/Scripts/python.exe app.py
```

Tunggu sampai `curl localhost:7860/api/health` menjawab `"model_loaded":true`.

Postgres lokal **tidak perlu** hidup untuk langkah ini — yang ditulis adalah Neon.

### 7c. Jalankan ketiga seed, berurutan

```bash
cd apps/web
npm run db:seed:neon              # admin + baris model (aman diulang)
npm run db:seed:content:neon      # 7 video
npm run db:seed:comments:neon     # 40 komentar, ±1 menit (inferensi nyata)
```

Ketiganya idempoten — aman dijalankan ulang.

Kalau muncul:

```
node: .env.neon: not found
```

berarti langkah 7a belum dikerjakan. Perintahnya sengaja **gagal keras** di situ
alih-alih melanjutkan tanpa berkas itu — melanjutkan berarti seed bisa jatuh ke
database yang salah tanpa kamu sadari.

**Perhatikan keluaran perintah ketiga.** Ia melaporkan setiap ketidaksesuaian
antara niat penulis komentar dan jawaban model dengan baris bertanda `⚠`. Kalau
ada, jangan diabaikan: itu berarti ada komentar spam yang tersimpan sebagai
komentar aman dan akan tampil publik sebagai spam yang lolos filter. Seed-nya
tetap "berhasil" tanpa galat sama sekali — itulah yang membuatnya berbahaya.
Penjelasannya di HANDOFF §6.1.

### 7d. Pastikan berhasil

```
https://<url-mu>.vercel.app/api/videos
```

Harus berisi 7 video. Lalu buka halaman depannya.

---

## Langkah 8 — Sapuan produksi

Enam hal, dan urutannya sengaja dari yang paling murah:

1. **Halaman depan** — video tampil, komentar tampil, tema terang/gelap bekerja.
2. **Moderator's View** — nyalakan sakelarnya. Komentar abu-abu harus berubah
   jadi kartu merah berskor. Ini membuktikan `DATABASE_URL` dan kontrak `reveal`
   bekerja di produksi.
3. **Banner cold start** — kalau Space sedang tidur, banner "membangunkan model"
   muncul. Tunggu sampai hilang.
4. **Kirim satu komentar judol** — pakai chip "Penyamaran karakter", lalu Kirim.
   Ini menguji jalur terpenting: browser → Space → Vercel → Neon. Berhasil berarti
   `NEXT_PUBLIC_ML_SPACE_URL` benar.
5. **Admin** — buka `https://<url-mu>.vercel.app/admin`. Tidak ada tautan menuju
   sana dari halaman mana pun (itu keputusanmu), jadi URL-nya harus diketik.
   Login `admin` / `demo123`. Periksa ketiga halamannya.
6. **Check Text** — di `/admin/check-text`, uji satu teks. **Ini satu-satunya
   yang menguji `ML_API_KEY`.** Kalau yang lain jalan tapi ini membalas galat,
   kuncinya tidak cocok dengan Space (langkah 1d).

### Cron: tidak bisa diuji hari ini

Cron `/api/cron/cleanup` sudah terdeklarasi di `apps/web/vercel.json`
(`17 3 * * *` UTC) dan Vercel akan menyisipkan `Authorization: Bearer
<CRON_SECRET>` sendiri. **Interval minimum Hobby adalah sekali sehari**, jadi
jalan pertamanya baru besok.

Setelah deploy, cek **Project → Settings → Cron Jobs**: jadwalnya harus terdaftar.
Kalau tidak muncul, `vercel.json` tidak terbaca — hampir selalu karena Root
Directory salah, sebab berkas itu harus berada di **`apps/web/`**, bukan akar repo.

Menguji manual dari browser akan membalas **401**, dan itu **benar** — endpoint
itu gagal tertutup tanpa token yang cocok.

---

## Hasil sapuan produksi 2026-08-04

Semua lewat HTTP ke `https://byte-filter-ai.vercel.app`, sesudah langkah 7.

| | Hasil |
|---|---|
| Halaman depan | ✅ **200**, 1.9 detik, 48 KB |
| `/api/videos` | ✅ **7 video**, jumlah komentar per video terisi |
| `/api/ml/health` | ✅ `available: true`, **`device: cuda`** |
| Login admin | ✅ 200 · password salah → **401** pesan identik |
| Ketiga halaman admin | ✅ 200 semua |
| **Check Text** | ✅ **200**, `judi 0.9999997`, **519 ms** — `ML_API_KEY` cocok dengan Space |
| `reveal=true` | ✅ 2 komentar diblokir, teks **dan** skornya terkirim |
| **Kontrak reveal** | ✅ tanpa cookie, keempat teks spam seed **0 kemunculan**. Dua kecocokan yang muncul adalah atribut `title` chip composer — jebakan §12(c) HANDOFF, sudah diperiksa konteksnya satu per satu |
| Penjaga cron tanpa token | ✅ **401** `"Tidak diizinkan."` |
| Seed Neon | ✅ 40 komentar · 11 diblokir · rata-rata 788 ms · **0 baris ketidaksesuaian** |

**Halaman depan 404 sebelum seed, dan itu benar.**
`lib/watch-data.tsx:33` berbunyi `semuaVideo[0] ?? notFound()`. Nol video → 404.
Jangan cari bug deploy kalau ini yang terlihat — cek `/api/videos` dulu.

**⬜ Yang belum diverifikasi: pendaftaran cron.** `vercel inspect` tidak
menampilkan cron, jadi ia harus dilihat di **Project → Settings → Cron Jobs**.
Jalan pertamanya baru besok (interval minimum Hobby sekali sehari), jadi
pembuktian sesungguhnya menunggu satu hari.

---

## Langkah 9 — Sesudah berhasil

1. **Catat URL live** untuk README tahap 14, beserta URL `/admin` dan
   kredensial demonya. Tanpa itu di README, dashboard-nya tidak akan pernah
   dibuka siapa pun.
2. **Hapus keempat nilai rahasia** dari Notepad/tempat sementaramu.
3. Deploy berikutnya otomatis: tiap `git push origin main` memicu build baru.

---

## Batasan yang perlu kamu tahu, bukan bug

| | |
|---|---|
| **±5 inferensi/hari per pengunjung** | Batas ZeroGPU anonim, dan batasnya **jumlah run**, bukan detik. Recruiter yang mencoba 2–3 komentar aman; yang mencoba seharian akan melihat pesan kuota. Pesannya menawarkan jalan keluar (login HF) dan ditampilkan apa adanya |
| **Neon tidur setelah 5 menit** | Bangun sendiri dalam ratusan milidetik. Tidak bisa dimatikan di tier gratis |
| **Space tidur kalau lama tak dipakai** | Pengunjung pertama melihat halaman "starting" milik HF. Berapa lama bangunnya **belum pernah diukur** |
| **Vercel Hobby non-komersial** | Portfolio termasuk penggunaan yang diizinkan |
| **Log runtime Vercel hanya 1 jam** | Kalau ada galat produksi yang perlu dilihat, lihat segera |
| **Cron presisi ±59 menit** | `17 3 * * *` bisa jalan pukul 03:17–04:16 UTC |

## Yang belum pernah terbukti di produksi

Ditulis terus terang karena kamu yang akan menemuinya lebih dulu:

- **Galat kuota ZeroGPU di browser.** Klasifikasinya teruji dengan string pesan
  asli, tapi jalurnya tidak pernah terpicu sungguhan — Gradio lokal tidak
  mengeluarkan galat itu. Baru akan terlihat saat seseorang menghabiskan
  jatahnya.
- **Angka cold start "±40 detik"** yang tertulis di banner
  (`src/app/api/ml/health/route.ts`) masih perkiraan. Kalau kenyataannya jauh
  berbeda, kalimat banner itu yang harus diperbaiki.
- **Latensi produksi.** Di Space GPU terukur 740 ms panggilan pertama dan 33 ms
  saat panas, tapi itu diukur lewat HTTP langsung, bukan dari browser lewat
  Vercel.
