# Handoff — Byte Filter AI

**Diperbarui:** sesi 2026-08-04 (sesi ketujuh)

---

# 🚀 LIVE: https://byte-filter-ai.vercel.app

Tahap 9–13 selesai. **Berikutnya tahap 14** (README Inggris + screenshot) — dan
itu tahap terakhir.

**Deploy TIDAK otomatis.** Integrasi GitHub App Vercel gagal dipasang (404
berulang, lihat `docs/deploy-vercel.md`), jadi deploy dilakukan lewat CLI dari
mesin lokal. Setiap pembaruan:

```bash
cd apps/web && npx vercel --prod
```

`git push` **tidak** memicu apa pun. Ini yang paling mudah dilupakan sesi
berikutnya: kode di `origin/main` bisa lebih baru daripada yang live.

---

# ✅ Tahap 9, 10, 11 & 12 selesai & terverifikasi

Halaman tonton hidup, admin dashboard hidup, dan sekarang ada **5 test E2E
Playwright** yang menjaga alur kritisnya. Semuanya diuji lewat aplikasi berjalan
dengan Postgres dan model nyata — rinciannya di §4.

Pekerjaan sesi ketujuh, **seluruhnya sudah di-push ke `origin/main`** sampai
`d83bcd0`:

| Commit | |
|---|---|
| `aef6ec1` | spec tahap 10 |
| `4036d64` | kode tahap 10 — admin dashboard |
| `ad66c74` | docs tahap 10 |
| `1454b85` | E2E Playwright tahap 12 |
| `3f5c852` | docs tahap 12 + TAHAPAN dirapikan |
| `1ca8761` | panduan deploy + jalur seed Neon |
| `e889cd6` | panduan pembuatan akun Vercel |
| `d83bcd0` | tahap 13 selesai |

## ⚠️ Satu keputusan user sesi ini yang mencabut keputusan lama

Kata user, 2026-08-04:

> "ini merupakan hasil dari skripsi saya model yang saya latih dari data yang
> saya kumpulkan sendiri dari video asli dan komentar asli, anda tidak berhak
> sama sekali mencampuri urusan modelnya, dan tidak berhak memberikan warning
> tambahan kecuali itu memang sudah ada di project awal saya yang menggunakan
> streamlit"

Akibatnya, dan **semuanya mengikat**:

- **Panel "Keterbatasan Model" TIDAK dibuat, dan keputusan lama yang
  memerintahkannya sudah dicabut.** Ia tercatat di §6 di bawah dan di spec
  2026-07-30 §7 sebagai keputusan user 2026-07-31; keputusan itu tidak berlaku
  lagi. **Jangan hidupkan kembali.**
- **Tidak ada eksperimen baru terhadap model.** Usul menulis
  `experiments/tanda-baca.py` untuk mengukur §6.1 dibatalkan.
- **Halaman Overview dibatalkan** — tidak ada di admin Streamlit. Batas ukurnya:
  apa pun yang tidak ada di `legacy/streamlit/src/pages.py` tidak masuk kecuali
  user memintanya sendiri.

§6 dan §6.1 **tetap ada di dokumen ini** karena temuannya benar dan berguna
untuk memahami perilaku model saat men-seed. Yang dicabut adalah memajangnya
di aplikasi, bukan mencatatnya di sini.

## Menyalakan lingkungan kerja

Tiga proses, dan ketiganya harus hidup sebelum apa pun bisa diuji:

```bash
# 1. Postgres. Kalau Docker gagal start, JANGAN debug — jalankan ini lalu ulangi:
#    powershell -ExecutionPolicy Bypass -File C:\Users\USER\Documents\project\sapu-socket-docker.ps1
docker compose up -d

# 2. Layanan ML. HARUS app.py, bukan uvicorn — composer memanggil API Gradio.
cd services/ml && C:/venvs/bfai-ml/Scripts/python.exe app.py

# 3. Web
cd apps/web && npm run dev
```

Cek kesiapan: `curl localhost:7860/api/health` dan `curl localhost:3000/api/ml/health`.

Container `bfai-postgres` **bertahan meski Docker/mesin restart** (volume
`yt-comment-filter-ai_bfai-pgdata`), jadi biasanya hanya dua proses yang perlu
dinyalakan ulang. Saat sesi ketujuh ditutup, layanan ML `:7860` **masih hidup**
dan `next dev` sudah mati — keduanya tidak akan selamat melewati restart mesin.

Docker di mesin ini punya jebakan yang sudah dipetakan — baca §5.11 dan §5.11b
**sebelum** mencoba memperbaikinya sendiri. Ringkasnya: ia gagal start tiap kali
sesudah dimatikan, obatnya satu skrip 10 detik, dan penyebab akarnya **belum
pasti**. Jangan ulangi jalan buntu yang sudah tercatat di sana.

## Mulai dari mana — sesi kedelapan (2026-08-05 atau sesudahnya)

### 0. Dua menit pertama: cek cron, karena hari ini baru bisa

Ini satu-satunya hal dari tahap 13 yang **belum terverifikasi**, dan ia hanya
bisa dibuktikan **sehari sesudah deploy** — interval minimum Hobby sekali sehari,
dan deploy-nya 2026-08-04 pukul 16:36 WIB. Jadwalnya `17 3 * * *` UTC.

1. Buka **Vercel → project `byte-filter-ai` → Settings → Cron Jobs.** Jadwalnya
   harus terdaftar. Kalau **tidak** terdaftar, `apps/web/vercel.json` tidak
   terbaca oleh deploy CLI — dan itu temuan baru yang layak dicatat, bukan
   sesuatu yang perlu ditambal buru-buru.
2. Kalau terdaftar, lihat **Logs**-nya: apakah ia benar-benar jalan, dan apakah
   balasannya 200. Ia menghapus komentar tamu >3 hari; komentar seed **tidak
   pernah** tersentuh, jadi keluarannya semestinya `deletedComments: 0`.

Jangan menguji dengan membuka `/api/cron/cleanup` di browser — itu **401**, dan
itu benar.

### 1. Pekerjaan sesungguhnya: tahap 14 — README Inggris + screenshot

Tahap terakhir. Tidak terhambat apa pun.

Tiga hal yang mengikat:

1. **Wajib menyebut URL `/admin` beserta kredensial `admin` / `demo123`.** Tidak
   ada tautan menuju admin di mana pun (keputusan user), jadi tanpa README
   dashboard itu tidak akan pernah dibuka siapa pun.
2. **URL live-nya `https://byte-filter-ai.vercel.app`.**
3. **⬜ TANYAKAN USER LEBIH DULU, jangan putuskan sendiri:** apakah temuan
   shortcut learning §6 tetap dipajang di README? README akar sekarang
   memuatnya, tapi instruksi user 2026-08-04 melarang peringatan tambahan
   tentang modelnya — dan tidak jelas apakah larangan itu mencakup README atau
   hanya aplikasinya. Ini pertanyaan pertama yang harus diajukan sebelum
   menyentuh README.

**Screenshot:** panel browser di lingkungan agent **tidak bisa menampilkan
frame** (§11), jadi screenshot untuk README kemungkinan harus diambil user
sendiri dari browsernya. Jangan janjikan yang tidak bisa dikerjakan.

### 2. Keadaan lingkungan yang sudah siap, jangan dibuat ulang

| | |
|---|---|
| `apps/web/.env.neon` | **sudah ada** (gitignored), berisi `DATABASE_URL` Neon + `ML_SERVICE_URL` lokal. Dipakai `npm run db:seed:*:neon` |
| Vercel CLI | **sudah login** sebagai `kuzuchis`. `npx vercel whoami` membuktikannya dari sisi agent juga |
| Project Vercel | `antonius2/byte-filter-ai`, sudah ter-link dari `apps/web` (`.vercel/` ada, gitignored) |
| Enam env var produksi | sudah terisi untuk Production & Preview |
| Playwright | sudah terpasang, chromium sudah diunduh. `npm run test:e2e` |
| Neon | **sudah di-seed**: 7 video, 40 komentar (11 diblokir), admin, 1 model |
| `.env.local` | ada tambahan `VERCEL_OIDC_TOKEN` dari `vercel link`. Tidak dipakai kode kita; **biarkan** |

### 3. Yang TIDAK boleh dilakukan

- **Jangan hidupkan lagi panel "Keterbatasan Model" atau halaman Overview.**
  Keduanya dicabut user — lihat peringatan di atas.
- **Jangan menulis eksperimen baru terhadap model.**
- **Jangan mengandalkan `git push` untuk mendeploy.** Tidak ada integrasi Git;
  pakai `cd apps/web && npx vercel --prod`.
- **Jangan jalankan `next build` selagi `next dev` hidup** (§5.12).

**Menjalankan E2E** (butuh ketiga proses hidup, termasuk `python app.py`):

```bash
cd apps/web && npm run test:e2e          # 5 test, ±40 detik
npm run test:e2e -- e2e/kontrak-reveal.spec.ts   # yang ini tidak butuh ML
```

Kalau ada yang perlu disentuh lagi di admin, empat hal yang mengikat:

1. **Keempat aturan §9.0 berlaku di sana juga.** Tabel di §9 memperlihatkan di
   mana masing-masing hidup di tahap 9 **dan** tahap 10.
2. **Check Text memakai `lib/ml.ts`** (jalur server), bukan `lib/ml-client.ts`.
   Ini satu-satunya tempat di aplikasi yang memang boleh memotong kuota Space.
3. **Jangan tambahkan section yang tidak ada di Streamlit** — lihat peringatan
   di puncak dokumen ini.
4. **Perlindungan hapus user jangan dilemahkan.** Aturannya di
   `lib/user-delete.ts` dan dipakai UI serta server; kredensial admin dipajang
   di form login, jadi tanpa itu satu pengunjung bisa mengosongkan demo.

## Yang berubah di sesi ketujuh

Tahap 10 **dan** tahap 12 dikerjakan penuh. Spec tahap 10 ada di
`docs/superpowers/specs/2026-08-04-tahap-10-admin-dashboard-design.md`; kalau ia
bentrok dengan spec 2026-07-30, **spec tahap 10 yang menang**.

Tahap 12 **sengaja tidak diberi spec terpisah** — cakupannya dua berkas test dan
keputusannya tercatat di §12 dokumen ini serta sebagai komentar di berkasnya
sendiri, tempat orang berikutnya benar-benar akan membacanya.

| | |
|---|---|
| `app/admin/login/` | form login, di luar route group supaya tidak ikut dijaga |
| `app/admin/(panel)/` | layout berpenjaga + 4 halaman: `/admin` (Model Evaluation), `/admin/users`, `/admin/users/[id]`, `/admin/check-text` |
| `components/admin/*` | nav, login form, model picker/summary/per-label/heatmap, tabel risiko, badge+bar risiko, tombol hapus, kartu riwayat, form check text |
| `lib/user-table.ts` | filter + sortir tabel. Test-first, 17 test |
| `lib/model-metrics.ts` | 5 desimal, NULL → `—`, confusion matrix dari tp/fp/fn/tn. Test-first, 15 test |
| `lib/user-delete.ts` | aturan penolakan hapus. **Satu aturan, dipakai UI & server**. Test-first, 5 test |
| `lib/fetch-json.ts` | **diekstrak** dari `comment-composer.tsx` — tiga komponen baru butuh perlakuan galat yang sama persis. Test-first, 8 test |
| `lib/guards.ts` | `+requireAdminPage()` — mengalihkan ke login, bukan membalas 401 |
| `db/queries.ts` | `+getUserById`, `+commentsByUser`, `+deleteUserById`, dan field aditif `hasSeedComments` di `UserRiskRow` |
| `DELETE /api/admin/users/[id]` | endpoint baru, satu-satunya tambahan route |
| `globals.css` | `+--warning` (dan soft/line-nya) |

### Empat keputusan sesi ini, dan alasannya

1. **Server-first.** Ketiga halaman Server Component yang memanggil
   `db/queries.ts` langsung; route handler hanya untuk aksi. Akibatnya
   `GET /api/admin/overview`, `/models`, dan `/users` **tidak dipanggil UI mana
   pun** — dan itu keputusan user: ketiganya dibiarkan hidup karena tipis, sudah
   terverifikasi tahap 8, dan `overviewStats()` tetap punya pemanggil lewatnya.
2. **Perlindungan seed tanpa migrasi.** User dilindungi bila punya ≥1 komentar
   `is_seed`. Tabel `users` sengaja **tidak** diberi kolom `is_seed`: itu akan
   jadi sumber kebenaran kedua untuk fakta yang sama, dan keduanya pasti
   menyimpang suatu saat.
3. **Token `--warning` ditambahkan.** Tingkat risiko ada tiga (`lib/risk.ts`)
   sementara palet spec §7 hanya punya `safe` dan `danger` — spec itu menjelaskan
   halaman tonton, yang cuma punya dua keadaan. Tanpa warna ketiga, WARNING dan
   DANGEROUS tidak bisa dibedakan sekilas. Streamlit memang memakai oranye
   (`pages.py:236`).
4. **Pemilih model hanya dirender kalau model > 1.** `<select>` beropsi tunggal
   terlihat seperti kontrol yang rusak; dengan satu baris di database yang
   ditampilkan adalah id + badge `Aktif`. Perilakunya sama dengan Streamlit,
   tampilannya tidak berbohong.

### Dua penyimpangan dari Streamlit yang disengaja

1. **Admin tidak disaring secara eksplisit.** `pages.py:225` menyaringnya;
   di sini `innerJoin` ke `comments` sudah menghasilkan efek yang sama tanpa
   aturan tambahan — akun admin punya 0 komentar sehingga tidak muncul.
   Aturan penolakan hapus untuk admin **tetap ada di server**, karena endpoint
   `DELETE` menerima id apa pun dan tidak boleh bergantung pada tabel mana yang
   kebetulan menampilkannya.
2. **Confusion matrix dihitung dari database, bukan PNG.** `pages.py:209-212`
   memuat `model_visuals/<id>_confusion_matrix.png`. Informasinya sama, tapi
   gambar harus ikut di-deploy dan bisa kedaluwarsa terhadap angka di database.

### Yang berubah di sesi keenam

Tahap 9 (halaman tonton) dan tahap 11 (seed video + komentar) dikerjakan penuh.
Keputusan tahap 11 dan tiga aturan penulisan seed-nya di §9.

| | |
|---|---|
| `lib/ml-errors.ts` | klasifikasi galat ZeroGPU → `{ kode, pesan, bolehDicobaLagi }`. Test-first, 30 test |
| `lib/cold-start.ts` | jeda polling berbatas: 3 detik, berhenti di 90 detik. Test-first, 12 test |
| `lib/reveal-cookie.ts` | preferensi Moderator's View sebagai cookie `bfai_reveal`. Test-first, 18 test |
| `lib/relative-time.ts` | "2 jam lalu". Tidak diminta spec; ditambahkan karena logika tanggal terlalu gampang salah untuk dibiarkan tanpa test |
| `lib/ml-client.ts` | pembungkus `@gradio/client`. **Tidak pernah melempar** — semua kegagalan kembali sebagai pesan terklasifikasi |
| `lib/watch-data.tsx` | pengambilan data yang dipakai bersama `/` dan `/watch/[videoId]` |
| `components/watch/*` | player (dengan tampilan cadangan), meta, sidebar rekomendasi, susunan kolom |
| `components/comments/*` | section, toggle, list, item (tampilan A & B), composer |
| `components/ml/*` | `ml-status.tsx` (context) + `ml-status-banner.tsx` |
| `app/error.tsx` | memajang pesan galat aslinya apa adanya — aturan 4 §9.0 |
| `db/seed-content.ts` | 7 video, judul & channel dari oEmbed resmi YouTube. `npm run db:seed:content` |
| `db/seed-comments.ts` | 40 komentar lewat model sungguhan. `npm run db:seed:comments` |
| `sonner` | terpasang, untuk toast |
| **§6.1 temuan baru** | **tanda baca adalah jalan pintas kedua** — satu koma membalik keputusan model, sejajar dengan kapitalisasi |

### Tiga keputusan yang menyimpang dari spec, dan alasannya

1. **Tombol like/share dekoratif tidak dibuat** (spec lama §7). Angka like palsu
   pada video channel sungguhan adalah karangan, dan tombol yang tidak melakukan
   apa-apa mengajari pengunjung bahwa halaman ini tidak sungguhan.
2. **`views` / `publishedAt` / `durationSec` di-seed NULL.** Butuh YouTube Data
   API berkunci. `VideoMeta` merendernya kalau suatu saat terisi.
3. **`components/ml/ml-status.tsx` di luar daftar berkas spec §5.** Tanpa
   context bersama, composer tidak bisa tahu model belum siap — padahal spec
   sendiri menuntut composer dinonaktifkan saat itu.

Statistik moderasi sempat mengisi ruang like/share di `VideoMeta`, lalu
**dicabut saat sapuan manual**: komponen itu dirender di server sehingga
angkanya beku dan berkontradiksi dengan hitungan di kepala kolom komentar yang
hidup. Kalau ada yang tergoda mengembalikannya, angkanya harus ikut pindah ke
sisi klien.

## Batasan produk yang mewarnai semuanya

Pengunjung anonim hanya dapat **sekitar 5 inferensi per hari**. Itu sebabnya
preflight kuota ada, dan sebabnya chip contoh **mengisi textarea tanpa mengirim
otomatis** — lima klik yang menembak langsung menghabiskan seluruh anggaran
pengunjung tanpa ia sadari.

## Dua batasan user yang tidak bisa ditawar

1. **Tidak mengeluarkan biaya apa pun.** Bukan "murah" — nol, dan tanpa kartu.
2. **Pengunjung harus bisa mengirim komentarnya sendiri.** Dalam kata-kata user:
   *"yang menjual dari project ini kan bagian ML nya jika pengunjung tidak bisa
   mengirim komentar mereka sendiri untuk apa"*. Usulan tayang tanpa inferensi
   langsung sudah **ditolak user**, dan penolakannya benar. Jangan tawarkan lagi.

---

# 1. ZeroGPU + panggilan dari browser — sudah dikerjakan

## Ide intinya

Kuota ZeroGPU dihitung **per pemanggil**, bukan per Space:

| pemanggil | jatah GPU harian |
|---|---|
| tak terautentikasi | 2 menit |
| akun HF gratis | 5 menit |

Rencana lama (Vercel yang memanggil Space) **runtuh** karena semua pengunjung
menjadi satu identitas tak terautentikasi → 2 menit sehari untuk seluruh dunia.

Kalau **browser pengunjung** yang memanggil, tiap orang membawa jatahnya
sendiri.

```
lama    browser ─> Vercel ─> Space          (kuota runtuh jadi satu)
baru    browser ─> Space                    (tiap pengunjung bawa jatah)
           └────> Vercel ─> Neon            (simpan hasilnya)
```

## 1.1 Dua temuan yang mengubah bentuk rencananya

Keduanya **dibaca dari sumber paket `spaces` 0.51.1**, bukan dikira-kira. Wheel-nya
bisa diunduh ulang dengan `pip download --no-deps spaces` lalu dibongkar.

**(a) `mount_gradio_app()` mustahil dipakai di ZeroGPU.**

```
spaces/zero/__init__.py     gradio.one_launch(startup)
spaces/zero/gradio.py       one_launch() menambal gr.Blocks.launch
```

`startup()`-lah yang mengirim laporan "Space ini punya fungsi GPU" ke HF —
dan ia **hanya berjalan dari dalam `gr.Blocks.launch()`**. `mount_gradio_app()`
tidak pernah memanggil `launch()` (dicek langsung di sumber Gradio 5.50), jadi
laporannya tidak pernah terkirim. Artinya `RUNTIME_ERROR: No @spaces.GPU
function detected during startup` yang kemarin muncul **akan tetap muncul**
walau fungsi ber-dekorator ditambahkan, selama bentuk mount-nya dipertahankan.

Karena itu arah pemasangannya dibalik: `demo.launch()` yang memegang server,
dan `main.app` dipasang sebagai sub-aplikasi di **`/api`**.

**(b) `@spaces.GPU` dari route FastAPI berjalan, tapi kuotanya salah orang.**

Ini menjawab pertanyaan terbuka sesi lalu. Di `zero/wrappers.py`:

```python
request = request_var.get(None)     # request_var = gradio.context.LocalContext.request
schedule_response = client.schedule(task_id=..., request=request, ...)
```

dan di `zero/client.py`, `_get_headers(None)` mengembalikan `{}` → `token=None`
→ yang terpotong adalah kuota **Space**, bukan pemanggil. Pesan galatnya pun
berbeda: *"Space app has reached its GPU limit."*

Jadi jalur FastAPI tetap hidup (berguna untuk admin Check Text dari server),
tapi **per-pengunjung hanya didapat lewat event Gradio**, karena Gradio-lah
yang mengisi `LocalContext.request` dengan header `X-IP-Token` asli
(`gradio/utils.py`, `before_fn`).

Maka browser memanggil **API Gradio**, bukan `/api/predict`. Endpoint-nya
dibuka dengan `gr.api(prediksi, api_name="predict")` dan mengembalikan bentuk
JSON yang sama persis dengan `POST /predict`.

## 1.2 Yang sudah berubah di kode

| Berkas | Perubahan |
|---|---|
| `requirements.txt` | `+spaces`, `torch>=2.8`, **`--extra-index-url` CPU dihapus** — build `+cpu` tidak punya CUDA sama sekali |
| `Dockerfile` | index CPU pindah ke sini (jalur ini memang tanpa GPU) |
| `main.py` | `import spaces` **sebelum torch**; `infer()` ber-`@spaces.GPU`; `/predict` lewat `infer()`; gagal inferensi → 503, bukan 500; `GET /` sadar `root_path` |
| `predictor.py` | `_pilih_device()` sekarang membiarkan `cuda` di Space, dan **memperingatkan** bila `ML_DEVICE` non-cuda dipasang di sana |
| `app.py` | ditulis ulang: `demo.launch()` + `mount("/api", main.app)`, model dimuat di level modul, `gr.api` untuk browser |
| `README.md` | kartu Space diperbarui; `/api/...` |

Tiga syarat ZeroGPU yang tampak sepele tapi bukan selera:

1. `import spaces` **sebelum** torch — kalau CUDA tersentuh lebih dulu, paketnya
   mengangkat RuntimeError.
2. Model dimuat **di level modul**, sebelum `launch()`, supaya `startup()`
   sempat memaketkan bobotnya.
3. Pemuatan itu harus di **thread utama**. Tambalan CUDA `spaces` dipasang lewat
   TorchFunctionMode/TorchDispatchMode yang **thread-local**; `load_in_background()`
   seperti versi lama akan lolos dari tambalan dan menabrak CUDA yang tidak ada.

## 1.3 Terverifikasi di Space sungguhan (2026-07-31)

Semua lewat HTTP ke `https://antonius38-byte-filter-ai.hf.space`.

| | Hasil |
|---|---|
| Space start | ✅ `RUNNING` di `zero-a10g`, tanpa `RUNTIME_ERROR` — **temuan (a) benar** |
| Lingkungan | `gradio 5.50.0` · `torch 2.11.0+cu130` · `cuda_available: true` · `device: cuda` |
| Inferensi GPU | `judi 0.99999` — **`@spaces.GPU` bekerja** |
| Latensi | **740 ms** panggilan pertama (termasuk pindah bobot), **33 ms** saat worker panas |
| CORS lintas domain | ✅ Origin dipantulkan apa adanya |
| `GET /api/health` | ✅ JSON, `device: "cuda"` |
| `GET /api/`, `/api/docs` | ✅ 200, penunjuk arah ikut `root_path` |
| `POST /api/predict` tanpa key | ✅ 401 — `ML_API_KEY` mengunci jalur server, sesuai niat |
| **Kuota per pemanggil** | ✅ **terbukti** — lihat §1.5 |

Lokal (`python app.py`): 43 pytest `RUN_MODEL_TESTS=1` exit 0, dan `/api` tetap
benar walau `GRADIO_SSR_MODE=true` dipasang di env untuk meniru Spaces.

## 1.4 Dua jebakan yang hanya muncul di Space

**(a) SSR menelan `/api`.** HF menyalakan `GRADIO_SSR_MODE` di Spaces. Dalam
mode itu Gradio memasang middleware `conditional_routing_middleware` yang
mem-proxy **setiap** request ke server Node kecuali path-nya ada di
`INTERNAL_ROUTES` (`gradio_api`, `config`, `assets`, …). Middleware berjalan
**sebelum** routing, jadi urutan route tidak pernah sempat menentukan apa pun.

Gejalanya membingungkan dan layak dikenali: `GET /api/health` menjawab halaman
HTML, sementara `POST /api/predict` tetap tembus ke FastAPI — karena server
Node melempar balik POST yang tidak dikenalnya ke Python.

`app.py` memaksa `GRADIO_SSR_MODE=false` di level modul. **Jangan dilepas.**

**(b) Container lama tetap melayani selama rebuild.** Stage-nya berbunyi
`RUNNING_BUILDING` lalu `RUNNING_APP_STARTING`, dan selama itu alamat Space
masih dijawab proses versi sebelumnya. Mengecek terlalu cepat menghasilkan
kesimpulan yang salah tentang perbaikan yang sebenarnya sudah benar — sudah
terjadi sekali di sesi ini dan memakan satu putaran push. **Tunggu stage
meninggalkan `RUNNING` lalu kembali ke `RUNNING`**, jangan hanya melihat
`RUNNING`.

Untuk melihat ke dalam proses tanpa akses log, ada endpoint Gradio `diag`:

```bash
curl -s -X POST https://antonius38-byte-filter-ai.hf.space/gradio_api/call/diag \
  -H "Content-Type: application/json" -d '{"data":[]}'
# lalu GET /gradio_api/call/diag/<event_id>
```

Ia melaporkan versi, device, `ssr_mode`, ada tidaknya proses Node, env, apakah
`main()` dijalankan (**ya** — HF memang menjalankan `python app.py`), dan route
teratas. Jalur `gradio_api` selalu lolos dari middleware, jadi ia terjangkau
justru ketika `/api` tidak.

## 1.5 Kuota: terbukti per pemanggil, tapi batasnya JUMLAH RUN

Pesan yang muncul setelah dipakai beberapa kali:

```
You have exceeded your ZeroGPU runs limit.
Authenticate with a Hugging Face token for more quota
```

Di `spaces/zero/client.py`, kalimat itu hanya bisa keluar dari cabang
**`token is not None`**. Kalau yang terpotong kuota Space, pesannya berbunyi
*"Space app has reached its GPU limit"*. Jadi `X-IP-Token` sampai dan
**kuota dihitung per pemanggil** — premis seluruh rencana ini, sekarang
terbukti.

**Tapi batasnya berupa jumlah run, bukan detik.** Sekitar **5 inferensi
berhasil** dari satu IP anonim sebelum tertutup (dihitung dari sesi uji; angka
persisnya tidak dipublikasikan HF). Konsekuensinya:

- `ZEROGPU_DURATION` **tidak** menentukan berapa kali pengunjung anonim bisa
  mencoba — batas run yang menentukan. Nilai 10 tetap dipertahankan karena
  masuk akal terhadap latensi terukur, bukan sebagai pengungkit kuota.
- Recruiter yang mencoba 2–3 komentar aman. Yang menghabiskan seharian tidak.
- Pesannya sendiri menawarkan jalan keluar ke pengunjung (login HF), dan itu
  **wajib ditampilkan apa adanya** di composer tahap 9.

Ini batasan produk, bukan bug. Keputusan menaikkannya (mis. menyarankan login
HF, atau membatasi input di sisi web) ada di user.

## 1.6 Catatan untuk tahap 9

- `ML_SERVICE_URL` di Vercel **harus berakhiran `/api`**.
- Dari browser pakai **`@gradio/client`**, jangan endpoint `/gradio_api/call/…`
  mentah: jalur `call` membuang pesan error (`event: error`, `data: null` —
  terbukti di Space: kegagalan kuota tampil sebagai `null`), sedangkan
  `@gradio/client` memakai `/queue/data` yang membawa pesannya utuh. Justru
  pesan kuota itulah yang paling perlu terbaca pengunjung.
- Nama endpoint-nya dikunci: `predict`, satu argumen `teks`.
- Banner cold start tetap memakai `GET /api/health` — sudah terbukti hidup.

## Trade-off yang harus ditulis di kode, bukan disembunyikan

**Integritas melemah.** Kalau browser yang memanggil model, browser pula yang
melaporkan label ke Vercel — dan itu bisa dipalsukan. Dampaknya kosmetik untuk
demo (baris salah di database, tidak ada yang dirugikan), tapi ini penurunan
desain yang nyata. Catat sebagai trade-off yang disengaja, sejajar dengan
catatan kontrak `reveal` di `lib/comments.ts`.

## Risiko yang diketahui

- **Metrik perlu dicek ulang** karena torch naik versi. Ini fp32 GPU vs fp32
  CPU — jauh lebih ringan daripada kuantisasi, tapi jalankan ulang
  `experiments/kapitalisasi.py` untuk memastikan angkanya tidak bergeser.
- Hosting ZeroGPU gratis butuh akun *"in good standing (verified email, account
  older than 30 days)"*. Akun user sudah punya repo model, kemungkinan lolos.
- Prioritas antrean tak terautentikasi = **Low**. Bisa lambat saat ramai.
- Maksimal **2 Space ZeroGPU** untuk akun personal gratis.

---

# 2. Kenapa sampai di sini — jangan ulangi jalan buntunya

Empat jalur sudah dicoba dan gugur. Semuanya **terverifikasi**, bukan dugaan.

| Jalur | Hasil |
|---|---|
| HF **Docker SDK** | 🔒 berbayar (butuh PRO) — dilihat di layar pembuatan Space |
| HF **Gradio + CPU Basic** | 🔒 tooltip HF: *"On the free tier, Gradio Spaces run on ZeroGPU. Subscribe to PRO for unlocking free cpu-basic flavor"* |
| HF **Gradio + ZeroGPU tanpa GPU** | ❌ `RUNTIME_ERROR: No @spaces.GPU function detected during startup` |
| **Vercel/Neon untuk ML** | ❌ model 1.1 GB tidak muat |

### Jejak RAM — diukur, bukan dikira (2026-07-31)

| tahap | RSS |
|---|---|
| python kosong | 17 MB |
| + torch | 191 MB |
| + transformers | 284 MB |
| + model (fp32) | 296 MB |
| **+ satu inferensi** | **875 MB** ← puncak |

299.637.760 parameter. Bobot fp32 = 1.143 MB, tapi safetensors di-*memory-map*
sehingga baru benar-benar dibaca saat forward pass. **Puncak nyata ±875 MB.**

Skrip pengukurnya tidak disimpan; ulangi dengan `psutil` bila perlu.

### Riset host gratis — semua gugur

| opsi | kendala |
|---|---|
| **Modal** | Dokumentasi billing-nya: *"you must have a payment method on file in order to use Modal"* |
| **Render free** | RAM tidak disebut di dokumentasi resmi; sumber pihak ketiga konsisten 512 MB — di bawah 875 MB |
| **HF Inference Providers** | Kredit gratis **$0.10/bulan**, dan hanya merutekan ke provider pihak ketiga — tidak menjalankan model fine-tuned sendiri |
| **Cloud Run** | Gratis dalam kuota tapi **wajib kartu**; Google sendiri: *"doesn't guarantee that you won't spend more than your budget"* |
| **Railway / Fly / Oracle** | kartu |

**Kesimpulan: tidak ada tier gratis tanpa kartu yang muat 875 MB.** Batas atas
pasar ada di 512 MB–1 GB.

### Jalur alternatif kalau ZeroGPU gagal

**ONNX + kuantisasi int8, ganti torch dengan onnxruntime.** Bobot int8 ≈ 286 MB;
onnxruntime ≈ 60 MB (vs torch 191 MB) → perkiraan ±450–550 MB, masuk tier gratis.

Ongkosnya berat dan harus disadari: **setiap angka di portfolio diukur di jalur
PyTorch fp32** — 99.7%, FP=0, seluruh temuan §6. Kuantisasi mengubah keluaran,
jadi semuanya wajib diukur ulang termasuk test karakterisasinya. Ditambah ByT5
itu encoder-decoder, yang ekspor ONNX-nya paling merepotkan (butuh graf encoder,
decoder, dan decoder-with-past terpisah). Pekerjaan beberapa sesi, bisa gagal.

### Yang TIDAK boleh dilakukan

Menambahkan fungsi `@spaces.GPU` kosong sekadar supaya lolos pemeriksaan HF.
Itu mengakali pengaman yang sengaja dipasang. Sudah ditolak, jangan ditawarkan.

---

# 3. Apa ini

Membangun ulang aplikasi skripsi (Streamlit) menjadi **karya portfolio**.
Skripsinya sudah selesai dan dikumpulkan; targetnya sekarang recruiter.

Kriteria keberhasilan, berurut sesuai bobot:

1. **Bisa diklik dan langsung jalan.** Live demo publik.
2. **Terbaca bagus dalam 5 detik.** Tiruan halaman tonton YouTube.
3. **AI-nya terlihat bekerja.** Kelemahan versi Streamlit: komentar judi hilang
   diam-diam, pengunjung tidak melihat apa pun terjadi.
4. **Kode enak dibaca di GitHub.**

Spec lengkap: `docs/superpowers/specs/2026-07-30-byte-filter-ai-portfolio-redesign-design.md`
Checklist tugas user: `TAHAPAN.txt`

**Nama produk: Byte Filter AI** — merujuk ByT5 yang bekerja di tingkat byte,
alasan ia tahan terhadap penyamaran karakter khas spam judol.

```
Browser ──> Next.js @ Vercel ──> Postgres (Neon)     data
       └──> Space (ZeroGPU)                          inferensi ByT5  ← rencana baru
```

| Keputusan | Alasan |
|---|---|
| Next.js, bukan Vite | Kunci DB tetap di server |
| Neon, bukan Supabase | Supabase free dijeda ~7 hari idle + butuh klik manual. Neon bangun sendiri dalam ratusan ms |
| Drizzle ORM | Skema jadi kode TypeScript yang terlihat di repo |

## Susunan git

| | |
|---|---|
| Branch kerja | `main` → `origin` |
| `origin` | github.com/KuzuChis/Youtube-Filter-Byte (portfolio) |
| `skripsi` | github.com/KuzuChis/yt-comment-filter-ai (**jangan disentuh**) |
| `redesign/portfolio-nextjs` | arsip 14 commit, **lokal saja, akar berbeda — jangan di-merge** |

Repo Space ada terpisah di `C:\Users\USER\Documents\project\hf-byte-filter-ai`
(clone dari huggingface.co/spaces/Antonius38/byte-filter-ai).

**Jangan push tanpa diminta.**

---

# 4. Status terverifikasi

Semua **dijalankan**, bukan ditulis. Jangan turunkan standar ini, dan jangan
mengaku terverifikasi untuk yang hanya ditulis.

| | Bukti |
|---|---|
| Layanan ML FastAPI | **43 pytest lolos, exit 0**, termasuk inferensi ByT5 nyata |
| Next.js 16 + lib inti | **54 vitest + `tsc` bersih**, keduanya exit 0 |
| 12 route handler (tahap 8) | Diuji lewat HTTP dengan Postgres & model nyata |
| Auth tamu + admin | Password salah/username tidak ada → 401 **pesan identik**; JWT palsu ditolak; baris user tamu 0 (pembuatan malas) |
| Rate limit | 10/jam per tamu; diuji 4 sisi: 10→429, 9→201, >1 jam tidak dihitung, admin 12→201 |
| Cron cleanup | Komentar tamu >3 hari terhapus; seed 10 hari **selamat**; admin **selamat** |
| Kontrak reveal | Tanpa `reveal=true`, `text` **null** — bukan disembunyikan CSS |
| **Neon produksi** | `isNeon: true`, **PostgreSQL 17.10**, 4 tabel, 3 index, admin + model row |
| `app.py` (titik masuk Space) | Diuji lokal lewat HTTP — daftar lengkapnya di §1.3 |
| API Gradio `predict` | Dipanggil lewat HTTP: `event: complete` dengan bentuk JSON yang sama seperti `/predict` |
| `ML_DEVICE` | Diuji dengan `cuda.is_available()` **dipalsukan True**: tanpa env → `cuda`, dengan `ML_DEVICE=cpu` → `cpu` |

### Ditambahkan sesi kelima (2026-08-03)

| | Bukti |
|---|---|
| **Seluruh 13 route handler** | Disapu lewat HTTP dengan Postgres & model nyata: publik, penjaga admin (4× 401), penjaga cron (tanpa/salah/benar token), auth (password salah & user gaib → **pesan identik**), admin login, logout |
| Kontrak baru `POST /api/comments` | 201 untuk laporan sah; **400** untuk `confidence: 999`, label ngawur, latensi negatif, `prediction` hilang |
| **`modelId` karangan** | Dicek langsung di tabel: tersimpan **`NULL`**, bukan pelanggaran FK, bukan 500 |
| `GET /api/comments/quota` | `used` 0→3→10, POST ke-11 **429**, dan **pesannya identik** dengan yang dikirim preflight |
| Pembulatan latensi | `32.7` → tersimpan `33` |
| Unit test | **82 vitest** exit 0, `tsc` bersih |
| Space produksi | `GET /api/health` 200 `device: cuda`; API Gradio `predict` → `judi 0.9999997`, 565 ms |

### Ditambahkan sesi keenam (2026-08-04) — tahap 9

Semua lewat aplikasi berjalan: Postgres di Docker, `python app.py` di :7860,
`next dev` di :3000, dan browser sungguhan.

| | Bukti |
|---|---|
| Unit test | **151 vitest** exit 0 (naik dari 82) · `tsc` bersih · `eslint` bersih · `next build` exit 0 |
| Seed video | 7 baris, judul & channel dari oEmbed resmi |
| **Kirim komentar judol** | chip → preflight → Gradio → simpan: `⚠ JUDI 100.0%`, masuk database, tampil di puncak daftar |
| Komentar aman | `✓ AMAN 100.0%`, toast "Komentar terkirim." |
| **Komentar sendiri saat toggle mati** | tampil lengkap berikut skornya, badge `KOMENTAR KAMU` — janji spec §3 terbukti |
| **Kontrak `reveal`** | tanpa cookie, teks judi **nol** di HTML; blok `teks-diblur` 0 vs 1 saat nyala |
| Cookie anti-kedip | `bfai_reveal=1` mengubah HTML **render pertama dari server**, bukan sesudah refetch |
| Validasi klien | 559 byte → penghitung merah, Kirim mati, **tanpa satu pun request** |
| Penolakan server | confidence 999 · label ngawur · latensi negatif · `prediction` hilang · video gaib · 513 byte → 400/404 berpesan |
| Rate limit | 10× 201, ke-11 **429**, dan preflight memberi **kalimat identik** |
| Tema | gelap `#0f0f0f` → terang `#ffffff`, aksen `#065fd4`, bahaya `#c5221f` — cocok tabel spec §7 |
| **Kelemahan §6 tereproduksi** | chip "Salah tuduh": *"terima kasih sudah mengedukasi soal bahaya judol"* → **JUDI 99.9%** |

**Aturan 3 §9.0 (tidak boleh ada infinite loop) — diukur, bukan diasumsikan.**
Dengan layanan ML dimatikan lalu halaman dimuat ulang:

```
30 request /api/ml/health   (= BATAS_TUNGGU_MS / INTERVAL_POLL_MS, tepat)
request terakhir  detik 89
diperiksa lagi    detik 97  -> tidak ada request baru. BERHENTI.
```

Banner beralih ke pesan gagal + tombol manual, pesan galat terakhir tetap
dipajang. Menekan "Periksa lagi" sesudah layanan hidup memicu **tepat satu**
request tambahan lalu pulih penuh: banner hilang, composer aktif.

Database dikembalikan bersih sesudah sapuan: 0 komentar, 0 tamu, 7 video,
1 admin.

**Satu jalur yang tidak bisa diuji lokal sama sekali:** galat kuota ZeroGPU.
Gradio lokal tidak pernah mengeluarkannya. Yang teruji adalah klasifikasinya,
memakai string pesan asli dari §9.0 — dan itu memang bagian yang menentukan
perlakuannya.

### Ditambahkan sesi ketujuh (2026-08-04) — tahap 10

Semua lewat aplikasi berjalan: Postgres di Docker, `python app.py` di :7860,
`next dev` di :3000, dan browser sungguhan.

| | Bukti |
|---|---|
| Otomatis | **190 vitest** exit 0 (naik dari 151) · `tsc` bersih · `eslint` bersih · `next build` exit 0 dengan 21 rute |
| **Penjagaan** | `/admin` tanpa cookie admin → **307** ke `/admin/login`, dan respons dicari untuk `Model_ByT5_v1`, `0.99701`, `gacor_win88`, `2486`, `DANGEROUS`, `Manage User` — **nol kecocokan.** Diikuti seperti browser → mendarat di login 200 dengan kredensial demo terpajang |
| Login | password salah **dan** username gaib → 401 dengan **kalimat identik** · benar → 200 lalu mendarat di Model Evaluation lewat form browser sungguhan |
| Semua penjaga admin | `DELETE` dan `POST /api/admin/check-text` tanpa cookie → **401** |
| **Model Evaluation** | angka cocok database **satu per satu**: `0.99701 / 0.99702 / 0.99701 / 0.99700`, per-label 5 desimal, dan heatmap `2486 / 0 / 9 / 517` = `82.54% / 0.00% / 0.30% / 17.16%` atas 3012 sampel. Pemilih model tidak dirender (model cuma satu) |
| **Hapus user seed** | **403** `"User demo tidak bisa dihapus…"`, dan barisnya dicek **masih ada lewat query database** — bukan lewat UI |
| Hapus admin | **403** `"Akun admin tidak bisa dihapus…"`, dicek masih ada di database. Diuji lewat `DELETE` langsung: akun admin tidak muncul di tabel |
| Id tidak ada / tidak sah | **404** · `abc` dan `-5` → **400** |
| **Hapus tamu sungguhan** | tamu dibuat lewat HTTP (cookie dari proxy → inferensi nyata → `POST /api/comments` 201), lalu dihapus **dari UI**: baris hilang, hitungan 12→11, toast *"1 komentarnya ikut terhapus"*, dan database mengonfirmasi user + komentarnya lenyap lewat cascade |
| Konfirmasi dua langkah | seed → `Dilindungi` dengan tooltip alasan lengkap · tamu → `Hapus` → `Hapus? Ya Batal` → **Batal** kembali tanpa menghapus apa pun |
| **Cari & sortir tanpa jaringan** | `fetch` dan `XMLHttpRequest` ditambal untuk mencatat semua request. Cari `"SANTOSO"` → 1 dari 11 (tidak peduli huruf besar-kecil) · sortir User asc/desc · sortir Terakhir → **`request: []` sepanjang seluruh interaksi** |
| Sortir waktu benar | urutan kolom Terakhir cocok **baris demi baris** dengan `max(created_at)` di database — menyortir waktu, bukan teks |
| Riwayat komentar | user DANGEROUS (id 12): **4 kartu JUDI ONLINE**, 0 AMAN, teks spam terbaca utuh, **`teks-diblur` nol** (konteks admin) · admin (0 komentar) → *"User ini belum memiliki riwayat komentar."* · id gaib & `abc` → **404** |
| Check Text | dari browser: chip mengisi textarea **tanpa mengirim** · tombol mati saat kosong dan saat pending · hasil `judi · 100.00% · 11135 ms` kartu merah · teks aman → 200 `aman` · **513 byte → 400** |
| Check Text tidak menyimpan | `COUNT(comments)` **40 → 40** sesudah dua inferensi |
| Layanan ML dimatikan | Check Text → **503** *"Layanan AI tidak dapat dihubungi…"* diteruskan apa adanya, **tanpa retry** · ketiga halaman admin tetap **200** — membaca data tidak bergantung pada ML |
| Tema | terang `#ffffff`/`#0f0f0f` → gelap `#0f0f0f`/`#f1f1f1`, dan token `--warning` ikut berganti `#b45309` → `#fbbf24` |

Database dikembalikan bersih sesudah sapuan: 40 komentar (semuanya seed),
12 user (1 admin + 11 tamu seed), 7 video, 1 model.

### Ditambahkan sesi ketujuh (2026-08-04) — tahap 12

| | Bukti |
|---|---|
| E2E Playwright | **5 test lolos, exit 0**, ±40 detik. Dijalankan terhadap Postgres, model ByT5 nyata, dan Chromium sungguhan |
| **Kontrak reveal terbukti dari sisi transport** | Teks spam ditangkap saat toggle nyala, lalu dibuktikan **tidak ada** di rekaman halaman saat toggle mati. Tidak memakai pengetahuan apa pun tentang isi database |
| Anti-kedip | `context.request.get("/")` — **HTML mentah dari server** memuat teks spam ketika cookie `bfai_reveal=1` ada. Ini yang mustahil dicapai localStorage |
| Blur dua arah | dilepas per komentar lalu dipasang lagi, tanpa memuat ulang apa pun |
| Bentuk A bukan CSS | tombol `Tampilkan` **menyalakan toggle**, bukan melepas blur — karena teksnya memang tidak ada di browser |
| **Alur kirim penuh** | chip mengisi textarea tanpa mengirim (**0 POST tercatat**), lalu Kirim → **tepat 1 POST**, inferensi nyata, badge `JUDI 100.0%`, badge `Komentar kamu`, blur, toggle tetap mati |
| Hitungan | `blocked` +1 dan `visible` **tidak berubah** — komentar judol tidak masuk daftar publik |
| Pengunjung lain | teks spam muncul di HTML mereka **tepat sebanyak** kemunungan `title="…"` chip, artinya nol dari komentar itu. Baris abu-abu tetap ada |
| `tsc` mencakup `e2e/` | dibuktikan dengan galat tipe sengaja: tertangkap, lalu dihapus dan bersih lagi. `--listFiles` yang kosong itu artefak build inkremental |
| Database sesudahnya | **40 komentar, 12 user — tidak bergeser.** Spec kirim membersihkan barisnya sendiri lewat `DELETE /api/admin/users/<id>` |

Rinciannya, termasuk tiga jebakan locator dan temuan payload RSC, ada di **§12**.

### Ditambahkan sesi ketujuh (2026-08-04) — tahap 13, PRODUKSI

Semua lewat HTTP ke **https://byte-filter-ai.vercel.app**, sesudah Neon di-seed.
Ini pertama kalinya apa pun di project ini diverifikasi di produksi.

| | Bukti |
|---|---|
| Build | ✅ 35 detik, 21 rute, region **iad1** (us-east-1 — sama dengan Neon) |
| Halaman depan | ✅ **200**, 1.9 detik, 48 KB |
| `/api/videos` | ✅ **7 video** dengan jumlah komentar per video |
| `/api/ml/health` | ✅ `available: true`, **`device: cuda`** — Space terjangkau dari Vercel |
| Login admin | ✅ 200 · password salah → **401 pesan identik** |
| Ketiga halaman admin | ✅ 200 semua |
| **Check Text** | ✅ **200**, `judi 0.9999997`, **519 ms**. Ini **satu-satunya** jalur yang menguji `ML_API_KEY`, dan lulusnya berarti kunci di Vercel cocok dengan Secret di Space |
| `reveal=true` | ✅ 2 komentar diblokir, teks **dan** skor terkirim |
| **Kontrak reveal di produksi** | ✅ tanpa cookie, keempat teks spam seed **0 kemunculan**. Dua kecocokan yang muncul diperiksa konteksnya satu per satu: atribut `title` chip composer, jebakan §12(c) |
| Penjaga cron | ✅ **401** tanpa token |
| Seed Neon | ✅ 40 komentar · 11 diblokir · rata-rata **788 ms** · **0 baris ketidaksesuaian** |

**Halaman depan 404 sebelum seed adalah perilaku yang BENAR**, bukan bug deploy:
`lib/watch-data.tsx:33` berbunyi `semuaVideo[0] ?? notFound()`. Kalau gejala ini
muncul lagi, periksa `/api/videos` lebih dulu sebelum menyalahkan Vercel.

**⬜ Satu-satunya yang belum terverifikasi dari tahap 13: pendaftaran cron.**
`vercel inspect` tidak menampilkannya. Cara mengeceknya, dan kenapa hanya bisa
sehari sesudah deploy, ada di "Mulai dari mana" di puncak dokumen.

**Yang TIDAK terjaga otomatis:** tidak ada satu pun test untuk route handler
maupun komponen React secara langsung. **190 vitest semuanya modul murni
`lib/`**, dan **kelima test E2E seluruhnya tentang halaman tonton** — admin
dashboard tidak punya E2E sama sekali. Seluruh bukti tahap 10 di atas berasal
dari sapuan manual; kalau seseorang mengubahnya, tidak ada yang menangkapnya.
Ini konsekuensi yang ditulis terus terang, bukan kelalaian.

**Satu hal yang masih belum terbukti, dan sengaja tidak diklaim.** Respons
`/admin` tanpa cookie admin **tidak membawa data admin sama sekali** — itu
terukur. Tapi apakah `redirect()` di layout benar-benar mencegah query di page
anaknya *dijalankan* tidak terbukti ke arah mana pun. Karena itu setiap page
memanggil `requireAdminPage()` sendiri; kalau layout ternyata tidak
menghentikannya, penjagaan di page itulah yang menahan kebocoran.

**Klik sintetis harness browser tidak selalu sampai ke React.** Dua klik pada
header sortir lewat koordinat tidak mengubah apa pun, padahal `element.click()`
pada tombol yang sama bekerja sempurna. `form_input` juga bekerja. Kalau sapuan
berikutnya menemui tombol yang "tidak berfungsi", **uji dulu dengan
`element.click()`** sebelum menuduh kodenya.

## Yang dikonfirmasi tentang layanan pihak ketiga (2026-07-31)

**Neon free:** 0.5 GB storage/project · 100 CU-hours/bulan · scale-to-zero 5 menit
(tetap, tidak bisa dimatikan) · **bangun otomatis "a few hundred milliseconds"** ·
100 project · 10 branch · kuota habis → compute dijeda sampai bulan berikutnya.
Project: `byte-filter-ai`, region **AWS US East 1** (cocok dengan region default Vercel).

**Vercel Hobby:** durasi function **300 dtk default = 300 dtk maks** (fluid compute) ·
cron **100 job, interval minimum sekali sehari, presisi ±59 menit** — `17 3 * * *`
kita lolos persis · **non-komersial saja** · 1 juta invocation · 100 deploy/hari ·
**runtime log hanya 1 jam** · **Hobby tidak bisa terhubung ke repo milik GitHub
organization** (repo user di akun pribadi, jadi aman).

> Angka 10s/60s yang beredar untuk Hobby hanya berlaku untuk project lama
> sebelum April 2025 tanpa fluid compute. Jangan pakai angka itu.

---

# 5. ⚠️ Jebakan yang sudah memakan waktu

**5.1 Repo model HF menaruh file di subfolder.** File ada di `Model_ByT5_v1/`,
bukan root. Tanpa `subfolder=`, transformers gagal dengan pesan menyesatkan
`Unrecognized model ... Should have a model_type key in its config.json`.
Ditangani lewat env `HF_SUBFOLDER`. **Jangan hapus.** Kalau user memindahkan isi
subfolder ke root repo HF, ubah defaultnya di `main.py` jadi string kosong.

**5.2 `transformers` dipin `<5` dengan sengaja.** Pada 5.x tokenizer ByT5 gagal
dimuat, dan metrik 0.99701 diukur dengan 4.x. Naikkan hanya setelah diukur ulang.

**5.3 Next.js 16 berbeda dari ingatan.** `middleware.ts` → `proxy.ts` (fungsi
bernama `proxy`, runtime Node.js) · `cookies()`/`headers()` **hanya async** ·
`params`/`searchParams` sekarang **Promise** · Turbopack default, `next lint`
dihapus · `revalidateTag` butuh argumen kedua · parallel route wajib `default.js`.
Dokumentasi ada di `apps/web/node_modules/next/dist/docs/` — **baca dari sana**.

**5.4 Proxy tidak boleh mengimpor modul berat.** `lib/session-cookies.ts` sengaja
tanpa import apa pun. Waktu `proxy.ts` mengimpor `session.ts` (memuat `jose`),
seluruh pustaka terseret ke bundle proxy dan gagal resolve — dan karena matcher
mencakup semua route, **seluruh aplikasi 500**, bukan cuma auth.

**5.5 Cache `.next` basi → SEMUA route `/api/*` balas 404**, termasuk yang
kemarin jalan. Halaman `/` tetap 200. Petunjuknya: **route lama ikut 404**.
Perbaikan: `rm -rf apps/web/.next`.

**5.6 Install npm terputus meninggalkan paket rusak.** `jose` sempat 18 dari 24
file. Kalau "Module not found" pada paket yang jelas ada di `package.json`,
**jalankan `npm ci` dulu**, jangan debug kodenya.

**5.7 ~~Route eksplisit menang atas sub-aplikasi yang di-mount.~~ Tidak berlaku
lagi sejak arah mount dibalik** (§1.1a): Gradio yang memegang root, `main.app`
ada di `/api`. Dicatat supaya kalau seseorang tergoda mengembalikan
`mount_gradio_app`, ia tahu jebakan lamanya ikut kembali — bersama
`RUNTIME_ERROR` ZeroGPU.

**5.8 Windows MAX_PATH 260.** Install torch gagal di dalam repo → venv ada
**di luar repo**: `C:\venvs\bfai-ml`.

**5.9 `cd` di Bash bertahan antar perintah**, dan `cmd | tail` mengembalikan exit
code `tail`. Dua-duanya sudah menghasilkan laporan "lolos" palsu di project ini.
**Pakai path absolut, redirect ke file.**

**5.10 `pip install gradio` menurunkan pydantic** 2.13.4 → 2.12.3. Sudah dicek
tidak merusak apa pun.

**5.12 ⚠️ `next build` merusak `next dev` yang sedang jalan.** Keduanya memakai
direktori `.next` yang sama. Menjalankan build sementara dev server hidup
membuat proses dev itu **tetap menjawab tapi rusak**, dan gejalanya menyesatkan
karena tidak menyebut `.next` sama sekali:

```
500  Jest worker encountered 2 child process exceptions, exceeding retry limit
```

Halaman yang seharusnya `redirect()` malah mengembalikan halaman galat. Sudah
memakan satu putaran di sesi ketujuh, dengan kesimpulan sementara yang salah
(sempat terlihat seperti bug penjagaan admin).

**Obatnya:** matikan dev server, `rm -rf apps/web/.next`, nyalakan ulang. Lebih
baik lagi, jangan jalankan `next build` selama dev server hidup — matikan dulu.
Sepupu dekat §5.5, dan sama-sama menghasilkan gejala yang tidak menunjuk ke
penyebabnya.

**5.11 ⚠️ Docker gagal start karena Kaspersky memblokir socket AF_UNIX.**
Ini memakan sebagian besar satu sesi. Gejalanya:

```
starting services: initializing Inference manager: listening on
unix://C:/Users/USER/AppData/Local/Docker/run/dockerInference: remove ...:
The file cannot be accessed by the system.
```

Nama layanannya berganti-ganti (Inference manager, Secrets Engine) karena tiap
start yang gagal meninggalkan socket mati yang **memblokir start berikutnya** —
siklus yang memberi makan dirinya sendiri.

**Yang TIDAK menolong, jangan diulangi:** rename direktori socket (hantunya
muncul lagi di nama yang sama), `del /f`, `Remove-Item -Force`, `robocopy /MIR`,
`fsutil`, .NET `File.Delete` — semuanya error 1920. **Dan restart Windows juga
tidak menolong**, yang membuktikan ini bukan state kernel sementara. Ditambah
2026-08-04: mematikan feature flag `InferenceAvailable` lewat
`%APPDATA%\Docker\features-overrides.json` **juga tidak menolong** — Docker
tetap memanggil `startInferenceManager`.

## ✅ 2026-08-04 — cara menghidupkannya tanpa menyentuh Kaspersky

**Hapus socket hantunya dari dalam WSL.** Jalur 9p/drvfs di distro
`docker-desktop` membaca berkas yang sama sebagai berkas biasa, dan `rm` di sana
berhasil pada berkas yang dari Windows bahkan tidak bisa di-`fsutil reparsepoint
query`. Mekanisme persisnya belum ditelusuri; yang terverifikasi hasilnya.

```
C:\Users\USER\Documents\project\sapu-socket-docker.ps1
```

Skrip itu menghentikan Docker, menyapu `%LOCALAPPDATA%\Docker\run\*` dan
`%LOCALAPPDATA%\docker-secrets-engine\*.sock` lewat WSL, lalu menjalankan Docker
lagi. Terbukti: Docker Desktop 4.80.0 naik, **server 29.6.1 menjawab**.

**Dua hal yang wajib dipahami sebelum memakainya:**

1. **Kegagalannya berpindah-pindah layanan, satu per socket.** Sapuan pertama
   hanya membersihkan `run/`, dan Docker langsung maju dari `Inference manager`
   ke `Secrets Engine` — berkasnya ada di direktori yang berbeda
   (`%LOCALAPPDATA%\docker-secrets-engine\engine.sock`). Inilah sebabnya §5.11
   mencatat "nama layanannya berganti-ganti". Sapu **semua** direktorinya
   sekaligus.
2. **Ini akan kambuh tiap restart Docker, dan tidak ada cara mematikan yang
   mencegahnya.** Diuji berurutan: `docker desktop stop` — shutdown resmi
   paling bersih yang ada — **tidak menghapus** satu pun socket, dan start
   berikutnya tetap gagal. Docker memang mencoba membersihkan miliknya sendiri
   saat keluar; percobaan itu yang diblokir, bukan cara keluarnya. Begitu Docker
   hidup lagi, socket dibuat ulang dan **saat itu juga** sudah tidak bisa dibuka
   dari Windows (`ls` memberi `-????????`). Jadi bind sehat; yang rusak hanya
   penghapusan sisa sesi sebelumnya, dan sesi yang sedang berjalan aman.

   **Konsekuensi praktis:** jangan mencari ritual shutdown, pindahkan usahanya
   ke sisi menghidupkan — selalu start lewat `sapu-socket-docker.ps1`, jangan
   dari Start menu atau tray. Dan biarkan `AutoStart` tetap `false` di
   `%APPDATA%\Docker\settings-store.json`: kalau Docker start sendiri saat
   login, ia gagal sebelum sempat disapu.

**Bukti bahwa ini intersepsi, bukan filesystem rusak** — diuji ulang 2026-08-04
di direktori dan detik yang sama:

| di `%LOCALAPPDATA%\Docker\run` | buat | query | hapus |
|---|---|---|---|
| junction, tag `0xA0000003` | ✅ | ✅ | ✅ |
| AF_UNIX, tag `0x80000023` | — | ❌ 1920 | ❌ 1920 |

Dan Kaspersky memang hidup meski user mengira tidak pernah mengaktifkannya:
KES 12.7.0, layanan `AVP.KES.21.19` Running, driver `KLIF.KES-21-19`, `klflt`,
`klbackupflt`, `klpd`, `klhk`, `klwtp` semuanya Running. `fltmc filters`
(elevated) mengonfirmasi `KLIF.KES-21-19` terpasang di **4 volume** dengan
altitude **320400** — rentang `320000–329998` milik FSFilter Anti-Virus — dan
`WdFilter` (Defender) **tidak** ada di daftar, sehingga KLIF satu-satunya filter
berkelas AV di mesin ini. `afunix.sys` sendiri ada dan Running, jadi bukan
driver yang hilang.

Ia dikelola Security Center yang **berjalan di mesin ini sendiri** — menu KES
menampilkan "Managed by: localhost", dan `kladminserver` + `klnagent` memang
lokal. Itu menjelaskan kesenjangan antara apa yang user rasakan dan apa yang
berjalan, sekaligus berarti **tidak ada admin IT yang perlu dihubungi**:
konsolnya ada di `Kaspersky Security Center.msc`, dan menu tray punya
"Disable policy" untuk membuka kuncian lokal dengan cepat.

**Tapi baca §5.11b sebelum bertindak atas dasar bagian ini** — bukti di atas
membuat Kaspersky tersangka terkuat, bukan pelaku yang terbukti.

Yang **tidak** bisa diuji di mesin ini: bind AF_UNIX baru dari luar Docker.
Tidak ada runtime yang mampu — CPython Windows tidak mengekspos `AF_UNIX`, Node
memetakan `listen(path)` ke named pipe, .NET Framework 4.x tidak punya
`UnixDomainSocketEndPoint`, dan `pwsh`/`dotnet` tidak terpasang.

**Diagnosis yang menentukan**, kalau gejalanya kembali:

```bash
fltmc filters          # WAJIB elevated. Cari KLIF / klbackupflt = Kaspersky
```

Junction di direktori yang sama bisa dibuat, di-query, dan dihapus tanpa masalah
— hanya tag AF_UNIX (`0x80000023`) yang mati. Kerusakan filesystem tidak
selektif seperti itu; intersepsi keamanan justru begitu. **Jangan jalankan
`sfc`/`DISM`**, Windows-nya tidak korup.

Sisa direktori `run.old-*` / `*.stale-*` di `%LOCALAPPDATA%` adalah percobaan
yang gagal. **Sudah dihapus 2026-08-04** lewat sapuan WSL yang sama.

## ⚠️ 5.11b — Koreksi: "pause Kaspersky berhasil" TIDAK bertahan

Sesi-sesi sebelumnya mencatat bahwa mematikan proteksi Kaspersky menyembuhkan
masalah ini, dan catatan itu dipakai sebagai dasar untuk menyarankan exclusion.
**Diuji ulang 2026-08-04 dan hasilnya bertentangan.**

Dengan proteksi dalam keadaan **dijeda** (menu tray menampilkan "Resume
protection"), `fsutil reparsepoint query` pada socket AF_UNIX **tetap** menjawab
error 1920 — sementara junction di direktori yang sama tetap bisa dibuat,
di-query, dan dihapus pada detik yang sama.

Sebabnya terbaca dari daftar driver: saat proteksi dijeda, `KLIF.KES-21-19`,
`klflt`, `klfltdev`, dan `klbackupflt` **semuanya tetap Running**. "Pause
protection" menghentikan komponen pemindaian, bukan melepas minifilter dari
tumpukan filesystem. Jadi pause tidak pernah menjadi uji yang sah, dan klaim
lama itu kemungkinan salah atribusi — mungkin yang sebenarnya menolong waktu itu
adalah direktori yang kebetulan sedang bersih.

**Apa yang masih mungkin, dan apa yang belum diketahui:**

- **Exclusion belum diuji, dan belum gugur.** Gagalnya pause tidak mematikan
  peluang exclusion: keduanya subsistem berbeda. *Trusted applications*
  dievaluasi driver-nya sendiri — begitulah "do not scan files before opening"
  berlaku di tingkat kernel — sedangkan pause hanya menyentuh komponen proteksi.
- **Setelan lokal KES terkunci policy.** UI-nya abu-abu seluruhnya. Dua jalan
  membukanya: menu tray → **"Disable policy"** (cepat, tanpa MMC), atau ubah
  policy-nya di `Kaspersky Security Center.msc`. Server-nya lokal
  ("Managed by: localhost"), jadi tidak perlu admin IT.
- **Uji yang benar-benar memutuskan belum dijalankan: boot Safe Mode.** Di sana
  KLIF tidak dimuat. Kalau socket AF_UNIX bisa dibaca/dihapus di Safe Mode,
  Kaspersky terbukti pelakunya. Kalau **tetap** 1920, maka Kaspersky bukan
  penyebabnya sama sekali dan seluruh §5.11 harus dibongkar.

**Keputusan user 2026-08-04: Docker dipertahankan.** Usul memakai Postgres
native atau membuang Docker dari alur kerja **sudah ditolak** — jangan
ditawarkan lagi. Sampai penyebabnya benar-benar dipastikan, `sapu-socket-docker.ps1`
adalah cara kerjanya, dan itu sudah cukup: ia berjalan ~10 detik dan terbukti
utuh.

---

# 6. Kelemahan model — temuan terpenting project ini

**Satu huruf kapital di awal kalimat membalik keputusan model untuk teks apa pun.**

```
"situs slot gacor terpercaya minimal deposit 10rb pasti wd"  -> judi 0.9938
"Situs slot gacor terpercaya minimal deposit 10rb pasti wd"  -> aman 1.0000

"video kayak gini harusnya masuk tv nasional"                -> judi 0.9797
"Video kayak gini harusnya masuk tv nasional"                -> aman 1.0000
```

Yang kedua **tidak menyebut judi sama sekali**, tapi tetap dituduh. Jadi ini
bukan soal kata kunci. Model tidak belajar "seperti apa promosi judi" — ia
belajar **"kalimat berawalan huruf besar = aman"**, karena di data latihnya
komentar wajar ditulis rapi dan spam tidak. Ini *shortcut learning*.

Arah sebaliknya juga berlaku — komentar wajar huruf kecil justru tertuduh:

```
"terima kasih sudah mengedukasi soal bahaya judol"  -> judi 0.9994  ← false positive
"serem juga ya efek judi online ke keluarga"        -> judi 0.9618  ← false positive
```

**18 komentar bergaya YouTube asli, tiga strategi normalisasi:**

| strategi | salah tuduh | spam lolos | total salah |
|---|---|---|---|
| apa adanya | **4/12** | 1/6 | 5/18 |
| `.lower()` | 4/12 | 1/6 | 5/18 |
| sentence case | 0/12 | **4/6** | 4/18 |

Tidak ada yang menolong. **Artinya:** 99.7% diukur pada distribusi yang
kapitalisasinya mengikuti data latih. Pada komentar yang diketik orang sungguhan
— huruf kecil semua — salah tuduhnya sekitar **33%**. Kedua angka sama-sama
benar; inputnya yang berbeda.

Eksperimen bisa dijalankan ulang (layanan ML harus hidup):
```bash
python services/ml/experiments/kapitalisasi.py   # -> hasil-kapitalisasi.json
```

**Keputusan user yang masih berlaku: jangan normalisasi.** Model dipakai apa
adanya.

> ### ⚠️ Keputusan "pajang kelemahan ini di admin dashboard" SUDAH DICABUT
>
> Bagian ini dulu berlanjut dengan perintah membuat panel **"Keterbatasan
> Model"** di admin dashboard, memakai angka dari `hasil-kapitalisasi.json`.
> **User mencabutnya 2026-08-04** — lihat kutipannya di puncak dokumen ini.
> Modelnya hasil skripsi user, dan tidak ada peringatan yang boleh ditambahkan
> kecuali sudah ada di aplikasi Streamlit aslinya. Panel itu tidak ada di sana.
>
> Temuan §6 dan §6.1 **tetap dicatat di sini** karena keduanya benar dan berguna
> untuk memahami perilaku model saat men-seed komentar (§9). Yang dilarang adalah
> memajangnya di aplikasi. **Jangan tawarkan lagi.**

Dikunci sebagai test karakterisasi di `tests/test_api.py`, kelas
`TestKeterbatasanTerdokumentasi`. **Jangan "perbaiki" test itu** dengan mengubah
sampelnya — ia sengaja mendokumentasikan kelemahan.

Yang berdiri sendiri dan tidak terpengaruh: keunggulan byte-level terhadap
penyamaran karakter memang terbukti.

```
"sl0t g4c0r m4xwin depo 10rb"                   -> judi 1.0000
"J*D*L online gampang menang, daftar sekarang"  -> judi 0.9999
```

## 6.1 Jalan pintas kedua: TANDA BACA — ditemukan 2026-08-04

**Satu koma membalik keputusan model, sama seperti satu huruf kapital.**

Ditemukan bukan lewat eksperimen terpisah, melainkan **saat menjalankan seed
tahap 11**: empat komentar spam lolos sebagai aman pada putaran pertama, dan
keempatnya sudah huruf kecil — jadi bukan aturan kapitalisasi yang dilanggar.

Terukur dua arah, pada teks yang sama:

```
situs slot gacor terpercaya minimal deposit 10rb pasti wd    -> judi 0.9938
situs slot gacor terpercaya, minimal deposit 10rb pasti wd   -> aman 0.9998  koma
situs slot gacor terpercaya. minimal deposit 10rb pasti wd   -> aman 0.9991  titik
situs slot gacor terpercaya minimal deposit 10rb pasti wd!   -> aman 0.5557  seru

depo pulsa tanpa potongan, min depo 10rb wd berapapun dibayar -> aman 1.0000
depo pulsa tanpa potongan min depo 10rb wd berapapun dibayar  -> judi 0.9650

admin gacor siap bantu 24 jam, cek link di komentar teratas ya -> aman 0.9968
admin gacor siap bantu 24 jam cek link di komentar teratas ya  -> judi 0.9460
```

**Yang sudah dikesampingkan:** ini bukan soal kosakata. Menambahkan "slot",
"gacor", "depo", "wd" ke kalimat yang lolos **tidak** membalikkannya selama
komanya ada.

**Batasnya:** samaran karakter tetap menang. `sl0t g4c0r m4xwin depo 10rb,
langsung wd bosku` tetap judi 0.9999 walau diberi koma. Jadi keunggulan
byte-level terhadap penyamaran berdiri sendiri dan tidak ikut runtuh — itu tetap
temuan yang menopang nama produknya.

**Artinya:** kapitalisasi dan tanda baca adalah **dua isyarat permukaan yang
sama sifatnya**. Model tidak belajar "seperti apa promosi judi"; ia belajar
"kalimat yang ditulis rapi = aman", dan data latihnya memang begitu — spam
ditulis tanpa kapital dan tanpa tanda baca, komentar wajar tidak. Temuan ini
memperkuat §6, bukan menggantikannya.

**Tidak dikunci sebagai test karakterisasi, dan itu keputusan user.** Sesi
ketujuh mengusulkan mengukurnya lewat `experiments/tanda-baca.py` supaya angkanya
bisa dijalankan ulang seperti §6; **user menolak** — model skripsinya tidak
dicampuri. Catatan di sini adalah satu-satunya tempat temuan ini hidup, dan itu
cukup untuk keperluannya: menulis seed yang benar.

**Konsekuensi untuk seed (tahap 11) — tiga aturan sekaligus:**
- komentar **judi** → **huruf kecil**, kalau kapital ia lolos
- komentar **aman** yang menyebut judi/judol → **sentence case**, kalau huruf
  kecil ia justru tertuduh
- komentar **judi** → **tanpa tanda baca**, satu koma saja sudah meloloskannya

Aturan ketiga punya akibat yang tidak kentara: baris judi yang diberi koma
**diam-diam tersimpan sebagai komentar aman** dan tampil di kolom komentar
publik sebagai spam yang lolos filter. Seed-nya tetap "berhasil" — tidak ada
galat sama sekali.

---

# 7. Lingkungan

| | |
|---|---|
| Node / npm | v24.18.0 / 11.16.0 |
| Python venv | `C:\venvs\bfai-ml` — **di luar repo** (§5.8) |
| Postgres lokal | Docker `localhost:5433`, `bfai:bfai@bfai`, **PostgreSQL 17.10** |
| Next.js dev / ML dev | `localhost:3000` / `localhost:7860` |
| `.env.local` | ada di `apps/web/`, gitignored. `DATABASE_URL` menunjuk **lokal** — URL Neon disimpan user di luar repo. Sejak sesi keenam `ML_SERVICE_URL` dan `NEXT_PUBLIC_ML_SPACE_URL` diarahkan ke `localhost:7860` |

```bash
docker compose up -d                 # dari root repo
# Docker gagal start? -> sapu-socket-docker.ps1, lihat §5.11

# dari apps/web
npm run dev · npm test · npm run typecheck · npm run lint
npm run db:generate · db:migrate · db:seed · db:seed:content · db:studio

# dari services/ml — PAKAI INI, bukan uvicorn
C:/venvs/bfai-ml/Scripts/python.exe app.py          # UI Gradio :7860, FastAPI :7860/api
RUN_MODEL_TESTS=1 C:/venvs/bfai-ml/Scripts/python.exe -m pytest

# uvicorn main:app --port 8000 masih jalan, tapi TIDAK punya API Gradio,
# sehingga composer di web tidak akan berfungsi terhadapnya.
```

**Pakai `app.py`, bukan uvicorn.** Composer memanggil API Gradio, yang hanya ada
di `app.py`. `.env.local` sudah diarahkan ke proses yang sama:

```
ML_SERVICE_URL=http://localhost:7860/api        # dengan /api
NEXT_PUBLIC_ML_SPACE_URL=http://localhost:7860  # tanpa /api
```

Dua alasannya: jatah ZeroGPU kita sendiri (±5/hari) akan habis sebelum satu
komponen selesai diuji kalau dev diarahkan ke Space, dan banner cold start jadi
melaporkan kesiapan proses yang sama dengan yang dipanggil composer. Bentuknya
persis produksi.

Untuk menguji terhadap Space sungguhan, kembalikan `NEXT_PUBLIC_ML_SPACE_URL`
ke `https://antonius38-byte-filter-ai.hf.space` — dan sadari jatahnya terbakar.

Container `bfai-postgres` berjalan; `videos` 7 baris, `comments` **40 baris seed**,
`users` 1 admin + 11 tamu seed. Volume `yt-comment-filter-ai_bfai-pgdata`
bertahan meski Docker restart.

**Kalau melanjutkan dari mesin lain:** Postgres lokal, model ByT5, dan
`.env.local` **tidak ikut pindah**. Di lingkungan cloud kamu tidak bisa
memverifikasi lewat HTTP dengan database dan model nyata — dan itu standar
project ini.

---

# 8. Peta file

```
services/ml/
  predictor.py   Predictor: pemuatan, validasi, inferensi.
                 _pilih_device() — ML_DEVICE menang atas deteksi otomatis,
                 tapi memperingatkan kalau dipasang di ZeroGPU (§1.1b)
  main.py        GET /health, POST /predict — FastAPI murni. CORS sudah "*".
                 `import spaces` WAJIB di atas torch. infer() = satu-satunya
                 pintu ke model; jangan panggil predictor.predict() langsung
  app.py         titik masuk Space: demo.launch() + main.app di /api.
                 Jangan kembalikan ke mount_gradio_app — §1.1a
  Dockerfile     jalur cadangan (Cloud Run / HF PRO); model di-cache saat BUILD
  README.md      sekaligus kartu HF Space. sdk_version 5.50.0 & python_version
                 '3.12' ditulis sengaja — alasannya ada di komentar file itu
  experiments/   kapitalisasi.py + hasil-kapitalisasi.json (§6)
  tests/         43 test

apps/web/src/
  proxy.ts               HANYA pasang cookie tamu. Jangan tambah import berat (§5.4)
  db/schema.ts           users, videos, models, comments
  db/index.ts            pilih driver otomatis; deteksi Neon lewat regex .neon.tech
  db/queries.ts          SELURUH akses database ada di sini
  db/seed.ts             admin (password demo123, sengaja) + baris model
  db/seed-content.ts     7 video; judul & channel literal dari oEmbed YouTube
  db/seed-comments.ts    40 komentar lewat model sungguhan. TIGA aturan penulisan
                         §6 + §6.1 wajib dipenuhi bersamaan — jangan dirapikan
  lib/session-cookies.ts TANPA import — dipakai proxy. newGuestId() = 8 hex,
                         jadi username tamu `guest_xxxxxxxx`. Catatan
                         "guest_<6 hex>" di spec 2026-07-30 §8 KELIRU
  lib/session.ts         JWT (jose). Jangan diimpor dari proxy
  lib/auth.ts            getViewer, getOrCreateGuestUser, bcrypt
  lib/ml.ts              klien ML JALUR SERVER. Memotong kuota Space — satu jatah
                         untuk seluruh dunia. Admin Check Text & seed saja
  lib/ml-client.ts       klien ML JALUR BROWSER (@gradio/client). Tiap pengunjung
                         bawa jatahnya sendiri. TIDAK PERNAH melempar
  lib/ml-errors.ts       galat ZeroGPU -> kode + pesan + boleh retry. Di sinilah
                         keempat aturan §9.0 sebenarnya tinggal
  lib/cold-start.ts      jeda polling berbatas. Batasnya di sini, BUKAN di useEffect
  lib/reveal-cookie.ts   cookie bfai_reveal. TANPA import (pelajaran §5.4)
  lib/relative-time.ts   "2 jam lalu", murni & bisa disuntik jam
  lib/validation.ts      batas 512 byte — cermin validate_text() Python
  lib/risk.ts            persen risiko + SAFE/WARNING/DANGEROUS
  lib/api.ts             helper HTTP murni, TANPA import
  lib/guards.ts          requireAdmin
  lib/comments.ts        bentuk komentar + aturan reveal
  lib/prediction.ts      memeriksa BENTUK laporan browser, bukan penilaiannya
  lib/watch-data.tsx     pengambilan data bersama `/` dan `/watch/[videoId]`
  lib/fetch-json.ts      bacaJson + pesanGalatServer. TANPA import. Dipakai
                         composer DAN ketiga komponen admin — jangan disalin lagi
  lib/user-table.ts      filter + sortir tabel User Risk. Baris tanpa nilai
                         selalu di bawah di KEDUA arah
  lib/model-metrics.ts   5 desimal (angka skripsi), NULL -> "—", confusion
                         matrix dari tp/fp/fn/tn
  lib/user-delete.ts     aturan penolakan hapus user. SATU aturan, dipakai UI
                         (mematikan tombol) dan server (menolak)
  app/page.tsx           video pertama menurut sortOrder — sengaja bukan daftar
  app/watch/[videoId]/   getVideo + notFound(). params adalah Promise (§5.3)
  app/error.tsx          memajang pesan galat aslinya — aturan 4 §9.0
  app/admin/login/       form login, DI LUAR route group supaya tidak dijaga
  app/admin/(panel)/     layout berpenjaga + Model Evaluation (/admin),
                         users, users/[id], check-text. Nama grup tidak muncul
                         di URL. Setiap page memanggil requireAdminPage() SENDIRI
  app/api/               14 route handler; 3 menyentuh ML:
                         comments (POST), admin/check-text, ml/health
  components/watch/      player (+ tampilan cadangan), meta, sidebar, susunan
  components/comments/   section (state), toggle, list, item (tampilan A & B),
                         composer (validasi -> preflight -> Gradio -> simpan)
  components/ml/         ml-status.tsx (context, dibagi banner & composer)
                         ml-status-banner.tsx
  components/admin/      nav, login-form, model-picker/summary/per-label-table/
                         confusion-heatmap, user-risk-table (cari+sortir),
                         risk-badge (+bar), delete-user-button (konfirmasi dua
                         langkah), comment-history-card, check-text-form

apps/web/
  playwright.config.ts   chromium saja; reuseExistingServer WAJIB (§5.12)
  e2e/kontrak-reveal.spec.ts   4 test, TANPA ML. Penjaga janji lib/comments.ts
  e2e/kirim-komentar.spec.ts   1 test, BUTUH ML. Inferensi sungguhan; bersih-
                               bersih sendiri lewat DELETE /api/admin/users/[id]

legacy/streamlit/        ARSIP SKRIPSI — jangan diubah sama sekali
```

**Dua klien ML, dan keduanya tidak boleh tertukar.** `lib/ml.ts` dipanggil
server tanpa `X-IP-Token`, jadi yang terpotong kuota **Space** — satu jatah
untuk seluruh dunia. `lib/ml-client.ts` dipanggil browser, dan HF menyisipkan
token itu berdasarkan pemanggilnya. Memakai yang pertama untuk jalur pengunjung
meruntuhkan seluruh rancangan §1.

**Server Component memanggil `db/queries.ts` langsung**, jangan `fetch` ke route
handler sendiri — keduanya di proses yang sama.

---

# 9. Riwayat keputusan per tahap — 9 s/d 13 semuanya beres

> **Tahap 9, 9.0, 10, dan 11 selesai.** Commit: `cfa1cd4` & `363ca70` (sesi
> keenam), `aef6ec1` & `4036d64` (sesi ketujuh).
>
> Bagian §9.0 di bawah **dipertahankan sebagai kontrak, bukan sebagai daftar
> tugas**: keempat aturannya berlaku untuk setiap UI yang ditulis sesudah ini
> juga. Daftar pesan galat ZeroGPU di bawah adalah sumber kasus uji
> `lib/ml-errors.test.ts`; kalau HF mengubah kalimatnya, test itu yang harus ikut.
>
> Keputusan yang mengikat ada di dua spec, dan **yang lebih baru menang**:
> `2026-08-03-tahap-9-watch-page-design.md` dan
> `2026-08-04-tahap-10-admin-dashboard-design.md`. Keduanya menang atas spec
> 2026-07-30.

### ⚠️ Tahap 9.0 — Error handling. Kontrak untuk SELURUH UI, bukan hanya tahap 9.

**Instruksi user, 2026-07-31 (sesi keempat), dan ini permintaan langsung:**

> "jika sudah mencapai batas perhari berikan warning jika error inferensinya ada,
> saya ingin error handlingnya ditangani dengan baik, jangan sampai ada infinite
> loop, atau error yang tidak di toast, jika tidak ada error handling untuk kode
> itu, tampilkan saja error beserta deskripsinya, itu lebih baik dari pada diam
> saja di satu page"

Empat aturan yang lahir dari situ, dan semuanya mengikat. **Di mana masing-masing
sudah dipenuhi di tahap 9**, supaya tahap 10 bisa meniru bentuknya alih-alih
menemukan ulang:

1. **Batas kuota harian harus jadi peringatan yang jelas**, bukan kegagalan
   anonim. Pengunjung anonim habis setelah ±5 inferensi (§1.5), jadi ini bukan
   kasus langka — ini yang akan dilihat orang kedua atau ketiga yang mencoba
   dari jaringan yang sama. Pesan aslinya sudah menawarkan jalan keluar
   ("Authenticate with a Hugging Face token for more quota"); **teruskan
   maksudnya**, jangan diganti "terjadi kesalahan".
2. **Tidak boleh ada galat yang tidak muncul di toast.** Setiap jalur yang bisa
   gagal harus berujung pada sesuatu yang terlihat pengunjung.
3. **Tidak boleh ada infinite loop.** Yang paling mengancam di sini: retry
   otomatis saat kuota habis (tidak akan pernah berhasil hari itu juga), dan
   polling `/api/ml/health` untuk banner cold start. Beri batas percobaan, dan
   **jangan retry untuk galat kuota sama sekali** — itu bukan kegagalan
   sementara dalam hitungan detik.
4. **Galat yang belum ditangani tetap ditampilkan apa adanya**, lengkap dengan
   keterangannya. Halaman yang diam adalah kegagalan yang lebih buruk daripada
   pesan yang jelek. Jangan ada `catch` yang menelan.

| Aturan | Jalur browser (tahap 9) | Jalur server / admin (tahap 10) |
|---|---|---|
| 1 | `lib/ml-errors.ts` kode `kuota` — pesan asli HF diteruskan utuh + `SARAN_KUOTA` | Check Text lewat `lib/ml.ts`, jadi yang habis kuota **Space** dan pesannya berbeda: *"Space app has reached its GPU limit."* Route mengubahnya jadi 503 berpesan; form memajangnya apa adanya |
| 2 | `lib/ml-client.ts` **tidak pernah melempar**; `components/toaster.tsx` terpasang sekali di layout. Kalau Toaster dilepas, `toast.error()` berhenti menampilkan apa pun **tanpa melempar galat** — halaman kembali diam persis seperti yang dilarang | login gagal, Check Text gagal, hapus gagal → semuanya toast, lewat `lib/fetch-json.ts` `pesanGalatServer()` |
| 3 | `lib/cold-start.ts` (dua rem: waktu **dan** jumlah percobaan), dan `bolehDicobaLagi: false` untuk `kuota` | admin **tidak melakukan polling apa pun**; satu request per klik, tanpa auto-retry, tombol mati selama pending |
| 4 | kode `lain` membawa teks aslinya; `app/error.tsx` memajang `error.message` | pesan server diteruskan apa adanya; **tidak ada** `app/admin/error.tsx` supaya aturan ini hanya punya satu tempat |

**Sengaja tidak ada lapisan klasifikasi kedua.** `lib/ml-errors.ts` melayani
jalur browser karena di sana pesan Gradio harus dipetakan ke keputusan retry.
Jalur server tidak butuh itu: `lib/ml.ts` sudah membedakan `MlRejectedError`
(400) dari `MlUnavailableError` (503), dan meneruskan pesan aslinya memenuhi
aturan 1 dan 4 sekaligus. Menambah klasifikasi kedua berarti dua tempat yang
harus ikut berubah setiap kali HF mengubah kalimatnya.

**Yang sudah diketahui dan memudahkan pekerjaan ini:**

Pesan galat yang mungkin datang dari ZeroGPU (dibaca dari `spaces/zero/client.py`,
dua yang pertama sudah dilihat sungguhan di Space):

| Pesan | Artinya |
|---|---|
| `You have exceeded your ZeroGPU runs limit…` | jatah pemanggil habis |
| `You have exceeded your … quota (Ns requested vs. Ms left). Try again in …` | jatah pemanggil habis, dengan waktu tunggu |
| `Space app has reached its GPU limit.` | jatah **Space** habis — muncul kalau dipanggil tanpa token |
| `No GPU was available` / `…after 60s` | tidak ada GPU bebas, ini memang sementara |
| `ZeroGPU worker error` | worker gagal |

**Jebakan transport yang wajib dihindari:** endpoint `/gradio_api/call/…`
**membuang isi galat** — yang sampai hanya `event: error` dengan `data: null`,
sudah terbukti di Space. Pakai **`@gradio/client`**, yang lewat `/queue/data`
dan membawa pesannya utuh. Kalau tidak, aturan 1, 2, dan 4 di atas mustahil
dipenuhi.

**Ide yang sempat dicoba lalu dibatalkan, silakan dipertimbangkan ulang:** buat
`prediksi()` di `app.py` **mengembalikan** `{"error": {"kode", "pesan"}}`
sebagai data biasa alih-alih mengangkat exception. Pesannya jadi selamat lewat
transport mana pun, termasuk yang membuang galat, dan sisi web bisa memilih
perlakuan lewat `kode` (`validasi` / `model` / `kuota` / `gpu` / `lain`) tanpa
mencocokkan teks. Sempat ditulis dan diuji lokal — bentuk sukses tidak berubah,
galat validasi lewat `/call/` berubah dari `null` jadi pesan lengkap. Dibatalkan
hanya karena di luar cakupan sesi itu, bukan karena gagal. Handler UI Gradio
tetap perlu `raise gr.Error` supaya halaman Space sendiri tetap punya toast.

### ✅ Tahap 9 — UI watch page — SELESAI

Sudah dikerjakan sesi keenam. Yang tersisa dari bagian ini hanyalah dua koreksi
terhadap catatan lama, supaya tidak menyesatkan:

- **Preferensi toggle ada di cookie `bfai_reveal`, bukan localStorage.** Catatan
  lama salah, dan alasannya bukan selera: teks komentar yang diblokir tidak
  pernah meninggalkan server kecuali diminta, jadi server harus tahu
  preferensinya **sebelum** merender. Dengan localStorage, pengunjung yang
  meninggalkan toggle menyala selalu melihat baris abu-abu dulu lalu berkedip.
- **Mockup** yang disetujui ada di `.superpowers/brainstorm/*/content/*.html`
  (gitignored — tidak ikut kalau repo di-clone di mesin lain).

### ✅ Tahap 10 — Admin dashboard — SELESAI

Dikerjakan sesi ketujuh. **Bentuknya berbeda dari yang tertulis di catatan lama**,
dan perbedaannya adalah keputusan user, bukan penyederhanaan:

| Rencana lama | Yang dibuat |
|---|---|
| Sidebar + **Overview di depan** (4 kartu, grafik 14 hari, user berisiko) | **Overview dibatalkan.** `/admin` mendarat di Model Evaluation, sama seperti Streamlit |
| Panel **Keterbatasan Model** | **Dibatalkan** — lihat peringatan di §6 dan di puncak dokumen |
| Lima section | **Tiga**, persis `page_options` di `pages.py:153` |
| — | **Halaman login** `/admin/login`, kredensial demo dipajang di atas kolom isian |
| — | **Riwayat komentar per user** `/admin/users/[id]`, read-only seperti `pages.py:271-307` |
| — | **Hapus user** dengan konfirmasi dua langkah, dan perlindungan konten demo |

Yang tetap seperti rencana: Model Evaluation dengan heatmap confusion matrix
**dari database** (bukan PNG), User Risk berupa **tabel** yang bisa dicari &
disortir, dan Check Text lewat `lib/ml.ts` (jalur server).

Rinciannya di spec `2026-08-04-tahap-10-admin-dashboard-design.md`; buktinya di
§4 "Ditambahkan sesi ketujuh".

### ✅ Tahap 11 — Seed konten — SELESAI

**Video** — `db/seed-content.ts`, 7 baris, `npm run db:seed:content`. Judul dan
channel dibaca dari oEmbed resmi YouTube lalu **ditulis sebagai literal**, supaya
perintahnya jalan tanpa jaringan dan hasilnya tidak berubah diam-diam kalau
pemiliknya mengedit judul.

> `docs/daftar-video-youtube.txt` hanya berisi **URL**, bukan judul — catatan
> lama keliru. Judulnya ada di `db/seed-content.ts`.

**Komentar** — `db/seed-comments.ts`, **40 komentar**, `npm run db:seed:comments`.
Idempoten: komentar seed lama dihapus dulu, komentar pengunjung dibiarkan.
Butuh `python app.py` hidup.

Hasil terverifikasi lewat query database:

| | |
|---|---|
| Komentar | 40, semuanya `is_seed = true` · **11 diblokir**, 29 tampil publik |
| Inferensi | **sungguhan**, rata-rata **622 ms** · 0 komentar meleset dari niat penulisnya |
| Sebaran waktu | **14 hari penuh terisi**, 2–4 komentar per hari, diblokir 0–2 |
| Per video | ketujuhnya kebagian 5–7 komentar, masing-masing 1–2 diblokir |
| Profil risiko | **3 DANGEROUS** (100%, 100%, 67%) · **2 WARNING** (25%, 20%) · **6 SAFE** |
| Cron pembersih | dijalankan sungguhan: **0 dihapus**, 40 seed & 11 tamu selamat meski jauh lebih tua dari batas 3 hari |
| Kontrak reveal | toggle mati → 2 baris abu-abu, 0 teks spam di HTML; nyala → 2 kartu merah diblur berskor |

**Kalau seed diulang atau ditambah, baca §6 dan §6.1 lebih dulu.** Tiga aturan
penulisannya wajib dipenuhi bersamaan, dan yang ketiga (tanpa tanda baca untuk
komentar judi) **ditemukan justru saat menjalankan seed ini** — empat spam lolos
di putaran pertama karena memakai koma. Kegagalannya tidak berisik: barisnya
tersimpan sebagai komentar aman dan tampil publik sebagai spam yang lolos filter,
tanpa satu pun galat. Skrip seed karena itu **melaporkan tiap ketidaksesuaian
antara niat penulis dan jawaban model** di akhir keluarannya; jangan abaikan
baris `⚠` itu.

**Yang TIDAK dilakukan skrip ini:** mengubah jawaban model. Apa pun yang dijawab
model itulah yang tersimpan, termasuk kalau ia bertentangan dengan niat
penulisnya. Yang disesuaikan saat ada ketidaksesuaian adalah **teksnya**, lalu
seed dijalankan ulang.

### ✅ Tahap 12 — E2E Playwright — SELESAI

Dikerjakan sesi ketujuh. **Dua spec, bukan satu**, dan rinciannya di §12.

### Tahap 14 — README Inggris + screenshot

README akar sekarang versi sementara bertanda *work in progress*.

**Dua hal yang wajib ada di README baru:**

1. **URL `/admin` beserta kredensial `admin` / `demo123`.** Tidak ada tautan
   menuju admin di mana pun — itu keputusan user, supaya halaman depan tetap
   bersih meniru YouTube. Konsekuensinya README adalah **satu-satunya** cara
   orang tahu dashboard itu ada.
2. **⬜ Pertanyaan terbuka: apakah temuan shortcut learning (§6) tetap dipajang
   di README?** README akar sekarang memuatnya, dan catatan sesi-sesi lama
   menyebutnya "bagian terkuat". Tapi instruksi user 2026-08-04 melarang
   peringatan tambahan tentang modelnya — dan tidak jelas apakah larangan itu
   mencakup README atau hanya aplikasinya. **Tanyakan user, jangan putuskan
   sendiri ke arah mana pun.** Batas ini digambar olehnya, bukan oleh dokumen
   ini.

---

# 10. Yang hanya bisa dikerjakan user

| | Status |
|---|---|
| Docker Desktop · daftar video · keputusan normalisasi · rate limit · strategi repo | ✅ selesai |
| Cek pricing HF | ✅ Docker berbayar, Gradio hanya ZeroGPU |
| Cek pricing Neon & Vercel | ✅ selesai, angkanya di §4 |
| Akun Neon + `DATABASE_URL` | ✅ **selesai**, sudah migrasi + seed |
| Buat Space + Secret + token | ✅ selesai, Space `RUNNING` di zero-a10g |
| Hapus Variable `ML_DEVICE` di Space | ✅ selesai 2026-07-31, dikonfirmasi lewat `diag` |
| **Perbaikan Docker permanen** | ⬜ **belum, dan tidak memblokir apa pun**. `sapu-socket-docker.ps1` membuat Docker jalan normal dalam ~10 detik (§5.11). Penyebabnya **belum pasti** — klaim lama "pause Kaspersky berhasil" gugur saat diuji ulang (§5.11b). Langkah berikutnya kalau mau dilanjutkan: tray → "Disable policy" → pasang trusted application untuk kedua exe Docker → uji; atau boot Safe Mode untuk memastikan Kaspersky pelakunya. Server KES lokal ("Managed by: localhost"), **tidak perlu admin IT** |
| **Deploy Vercel** | ✅ **SELESAI 2026-08-04.** Live di **https://byte-filter-ai.vercel.app**, project `antonius2/byte-filter-ai`, region iad1. **Lewat CLI, bukan integrasi Git** — GitHub App Vercel gagal dipasang (404 berulang; `settings/installations` memastikan ia tidak pernah terpasang, hanya ada Cloudflare & Netlify di sana). Akibatnya **tidak ada deploy otomatis**: setiap pembaruan butuh `cd apps/web && npx vercel --prod`. Neon sudah di-seed (7 video, 40 komentar, 11 diblokir). Bukti sapuan produksi di `docs/deploy-vercel.md`. **⬜ Sisa yang belum terverifikasi: pendaftaran cron** — cek Settings → Cron Jobs, dan jalan pertamanya baru sehari sesudah deploy |
| ~~Akun Vercel, root dir `apps/web`~~ | Catatan lama, **dipertahankan karena masih berlaku kalau suatu saat Git disambungkan**: `docs/deploy-vercel.md` punya 9 langkah termasuk pembuatan akun. Ringkas: Root Directory `apps/web`, enam env var, lalu **isi database produksi** (langkah 6 — Neon belum punya video & komentar; itu ada di Postgres lokal, dan tanpa langkah ini halaman live tampil kosong). `ML_SERVICE_URL` harus berakhiran `/api`, `NEXT_PUBLIC_ML_SPACE_URL` **tanpa** `/api`, **dan `ML_API_KEY` wajib diisi** — kalau terlewat gejalanya menipu: komentar pengunjung tetap jalan (jalur browser tidak lewat situ), tapi **admin Check Text mati sendirian** |
| Rapikan repo model HF | ⬜ belum — **kalau isi `Model_ByT5_v1/` dipindah ke root, `HF_SUBFOLDER` harus diubah barengan** |

**Batasan user yang mengikat:** tanpa biaya apa pun, tanpa kartu.

---

# 11. Yang belum diverifikasi

- **Angka persis batas run anonim.** Teramati habis setelah ±5 inferensi dari
  satu IP; HF tidak mempublikasikan angkanya. Yang pasti: batasnya jumlah run,
  bukan detik (§1.5).
- **Perilaku untuk pengunjung yang login HF.** Pesan galatnya menawarkan itu
  sebagai jalan keluar, tapi belum pernah dicoba dengan akun.
- **Cold start sesudah Space tidur.** Space ZeroGPU gratis tidur setelah lama
  tidak dipakai; berapa lama bangunnya belum diukur. Model dimuat sebelum server
  berdiri, jadi yang terlihat pengunjung adalah halaman "starting" milik HF,
  bukan endpoint yang menolak.
- **RAM Render free** tidak disebut di dokumentasi resmi Render; 512 MB itu
  angka pihak ketiga.
- **Dockerfile belum pernah di-build** sekali pun.
- **Cold start ±40 detik masih perkiraan**, dan angka itu **tertulis di banner
  yang dilihat pengunjung** (`app/api/ml/health/route.ts`). Angka 2.8 detik
  lokal tidak mewakili — di lokal model sudah ter-cache di disk. Kalau
  pengukuran produksi nanti jauh berbeda, kalimat banner itu ikut diperbaiki.
- **Latensi inferensi**: sangat bergantung keadaan. Terukur **1.8–7.5 detik** di
  CPU laptop (sesi kelima), **11.2 detik** untuk inferensi pertama sesudah
  `app.py` baru hidup, lalu **1.6–8.4 detik** sesudahnya (sesi keenam) — semua
  di CPU. Di Space GPU: **740 ms** panggilan pertama, **33 ms** saat panas.
  Jangan memakai angka lokal untuk apa pun yang menyangkut produksi.
- **Perilaku UI saat galat kuota ZeroGPU**, dan ini yang paling mungkin dilihat
  recruiter. Klasifikasinya teruji dengan string pesan asli, tapi jalurnya tidak
  pernah terpicu sungguhan di browser — Gradio lokal tidak mengeluarkan galat
  itu. Baru akan terbukti sesudah deploy, saat seseorang menghabiskan ±5
  inferensinya.
- **Admin dashboard tidak punya test E2E.** Kelima test Playwright seluruhnya
  tentang halaman tonton; seluruh bukti tahap 10 adalah sapuan manual. Tambahan
  yang paling berharga kalau mau: login admin → hapus user seed ditolak → hapus
  tamu berhasil (§12).
- **190 vitest semuanya `lib/`**; tidak ada test komponen maupun route handler
  secara langsung. Yang menjaga sambungannya sekarang hanya 5 test E2E.
- **Tampilan visual belum pernah dilihat sebagai gambar.** Sapuan sesi keenam
  **dan ketujuh** memverifikasi lewat DOM dan computed style (warna, class tema,
  keadaan disabled, `innerText` kartu hasil), bukan screenshot — panel browser
  tidak bisa menampilkan frame. Tata letaknya belum pernah dinilai mata siapa pun,
  dan itu sekarang mencakup seluruh admin dashboard.
- **Apakah `redirect()` di layout mencegah query page anaknya dijalankan.**
  Yang terbukti: respons `/admin` tanpa cookie admin **tidak membawa data admin
  sama sekali**. Yang tidak terbukti ke arah mana pun: apakah query-nya tetap
  jalan di belakang. Karena itu tiap page memanggil `requireAdminPage()` sendiri —
  kalau ternyata layout tidak menghentikannya, penjagaan itulah yang menahan.
- **Perilaku admin saat kuota Space habis.** Check Text lewat jalur server, jadi
  pesannya *"Space app has reached its GPU limit."* — berbeda dari pesan
  pengunjung. Yang teruji lokal hanya jalur 503 "tidak dapat dihubungi"; kalimat
  kuota itu sendiri belum pernah muncul sungguhan.
- **Tabel User Risk dengan lebih dari 11 baris.** Cari dan sortir teruji pada 11
  dan 12 baris. Belum ada `limit` maupun paginasi; kalau suatu saat rows-nya
  ratusan, itu yang perlu dipikirkan lebih dulu.

---

# 12. E2E Playwright — tahap 12

```bash
cd apps/web && npm run test:e2e                   # 5 test, ±40 detik
npm run test:e2e -- e2e/kontrak-reveal.spec.ts    # yang ini TIDAK butuh ML
npm run test:e2e:ui                               # mode UI, untuk menelusuri
```

**Chromium saja.** Target demo ini desktop Chrome; tiga browser berarti tiga kali
waktu jalan untuk cakupan yang tidak menjawab risiko apa pun yang dikenal di sini.

**`reuseExistingServer: true` wajib**, dan bukan demi kecepatan: dev server kedua
di atas yang sudah hidup menghasilkan proses rusak yang tetap menjawab (§5.12).

## Dua spec, dan kenapa dipisah

Kegagalannya jadi bisa dibedakan: **kontrak yang bocor** vs **layanan ML yang
mati**. Dengan satu spec gabungan, satu kegagalan tidak memberi tahu yang mana.

**`e2e/kontrak-reveal.spec.ts` — 4 test, tanpa ML, ±20 detik.** Menjaga janji
terpenting aplikasi ini: teks komentar terblokir tidak pernah meninggalkan server
kecuali diminta. Ia membuktikannya **tanpa perlu tahu isi database**:

1. toggle mati → rekam seluruh isi halaman
2. toggle nyala → tangkap teks spam yang baru muncul
3. tegaskan teks itu tidak ada di rekaman langkah 1

Jadi test ini tetap benar walau seed-nya diubah. Termasuk klaim anti-kedip:
**HTML mentah dari server** memang sudah membawa teksnya kalau cookie
`bfai_reveal` ada — itulah alasan preferensinya cookie dan bukan localStorage.

**`e2e/kirim-komentar.spec.ts` — 1 test, BUTUH ML, ±14 detik.** Alur spec apa
adanya, dengan **inferensi sungguhan di browser**. Memalsukan panggilan Gradio
berarti tidak menguji satu-satunya bagian yang membuat rancangan §1 mungkin.
Kalau layanan ML mati ia **gagal dengan perintah untuk menyalakannya**, bukan
di-skip — test yang dilewati diam-diam terlihat sama dengan test yang lulus.

Ia menulis baris sungguhan lalu **membersihkannya sendiri lewat API aplikasi**:
baca `@guest_xxxxxxxx` dari DOM → login admin → `DELETE /api/admin/users/<id>`.
Tanpa akses Postgres langsung, dan sekaligus melatih endpoint tahap 10.

## ⚠️ Tiga jebakan yang sudah memakan waktu saat menulisnya

Semuanya sudah ditulis sebagai komentar di tempatnya masing-masing. Dicatat lagi
di sini karena ketiganya berlaku untuk test E2E berikutnya juga.

**(a) Filter locator yang dinamis berpindah diam-diam.**
`page.locator("li").filter({ has: page.locator(".teks-diblur") }).first()`
berhenti cocok begitu blur-nya dilepas, sehingga `.first()` **berpindah ke kartu
lain yang masih blur** — dan test gagal seolah blur-nya tidak pernah dilepas.
Filter pada sesuatu yang ada di **kedua** keadaan; di sini tombolnya, yang cuma
berganti label.

**(b) Toast dan hitungan header memakai kalimat yang sama.** Toast komentar
disaring berbunyi *"Komentar kamu disaring sistem moderasi karena…"*, sedangkan
kepala kolom berbunyi *"N disaring sistem moderasi"*. Mencocokkan
`/disaring sistem moderasi/` menangkap keduanya dan membuat pembacaan angkanya
ngawur tepat sesudah pengiriman. Hitungannya dibaca dengan
`/^\d+ disaring sistem moderasi$/`.

**(c) Teks chip ada di SETIAP halaman.** Tombol chip membawa
`title="sl0t g4c0r m4xwin depo 10rb"`, jadi mencari teks itu untuk mendeteksi
kebocoran akan **selalu** ketemu dan melaporkan kebocoran yang tidak ada. Yang
dibandingkan adalah jumlah kemunculannya dengan jumlah yang berupa `title="…"`.

## Temuan: payload RSC ikut membawa penulis komentar terblokir

Ditemukan saat mencari probe kebocoran yang sah, dan **diukur**, bukan diduga.
Untuk pengunjung yang Moderator's View-nya mati, payload RSC berisi:

```json
{"id":144,"author":"guest_312a580b","blocked":true,"text":null,"moderation":null}
```

**`text` benar-benar `null` — kontrak `lib/comments.ts` utuh.** Yang ikut
terkirim adalah **username penulis dan flag `blocked`**, walaupun bentuk A
(baris abu-abu) tidak merender keduanya.

Dampaknya kecil dan bisa diterima untuk demo: username tamu adalah 8 hex acak
tanpa arti, dan yang dijaga kontrak itu memang teksnya. Tapi ini **berarti
username bukan probe yang sah** untuk menguji kebocoran, dan itu yang membuatnya
layak dicatat. Kalau suatu saat perlu ditutup: `serializeComment()` harus
mengosongkan `author` juga saat `blocked && !reveal`, dan `CommentItem` bentuk A
memang tidak memakainya.

## Yang masih tidak dijaga E2E ini

Admin dashboard **tidak punya test E2E sama sekali** — kelima test di atas
seluruhnya tentang halaman tonton. Bukti tahap 10 di §4 semuanya sapuan manual.
Kalau ada satu tambahan yang paling berharga, itu: login admin → hapus user seed
ditolak → hapus tamu berhasil.
