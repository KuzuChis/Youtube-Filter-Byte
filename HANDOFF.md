# Handoff — Byte Filter AI

**Diperbarui:** sesi 2026-08-03 (sesi kelima)

---

# ✅ Backend selesai & terverifikasi — tinggal menulis UI tahap 9

Sesi keempat memindahkan arsitektur ML ke ZeroGPU, tapi **kodenya belum
menyusul**. Sesi kelima menyelesaikan itu, lalu menyusun spec tahap 9 lewat
brainstorming yang disetujui user per bagian.

**Baca ini lebih dulu:**

```
docs/superpowers/specs/2026-08-03-tahap-9-watch-page-design.md
```

Ia memuat seluruh keputusan tahap 9 berikut alasannya, dan **menggantikan** §8
spec 2026-07-30 pada bagian alur composer — spec lama itu masih menggambarkan
route handler memanggil `POST /predict` sendiri, bentuk yang sudah dibuang.

## Yang berubah di sesi kelima

| | |
|---|---|
| `POST /api/comments` | tidak lagi memanggil model; menerima laporan inferensi dari browser |
| `GET /api/comments/quota` | preflight baru — mencegah jatah ZeroGPU terbakar untuk request yang akan ditolak 429 |
| `lib/prediction.ts` | menyaring laporan browser: label ketat, confidence 0–1, latensi wajar, `modelId` tak dikenal → `null` sebelum menyentuh FK |
| `lib/rate-limit.ts` | `quotaStatus()` + alasan yang sudah basi diperbaiki (kini menjaga database, bukan kuota Space) |
| `@gradio/client` | terpasang, untuk composer |
| `.env.example` | akhirnya dilacak git — selama ini tertelan `.gitignore` padahal README menyuruh menyalinnya. Ditambah `NEXT_PUBLIC_ML_SPACE_URL` |

Commit `bef7f15` dan `9f7b7bd` di `main`. **Belum di-push.**

## Mulai dari mana

1. **Baca spec tahap 9** (path di atas).
2. Jalankan **`python app.py`**, bukan `uvicorn main:app` — lihat §7. Composer
   memanggil Gradio, dan jatah ZeroGPU kita sendiri akan habis kalau dev
   diarahkan ke Space.
3. Susun rencana implementasi, lalu kerjakan.

Urutan berkasnya sudah ditentukan di spec §5: **tiga modul murni ditulis
test-first lebih dulu** — `lib/ml-errors.ts`, `lib/cold-start.ts`,
`lib/reveal-cookie.ts` — karena di situlah ketiga aturan §9.0 sebenarnya
tinggal, dan di situ pula ia bisa diuji tanpa merender apa pun.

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

**Yang TIDAK terjaga otomatis:** tidak ada satu pun test untuk route handler.
82 vitest itu semuanya `lib/`. Seluruh bukti route di atas berasal dari sapuan
manual — kalau seseorang mengubah route, tidak ada yang menangkapnya sampai
tahap 12 (Playwright).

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
2. **Ini akan kambuh tiap restart Docker.** Diamati langsung: begitu Docker
   hidup, ketiga socket dibuat ulang dan **saat itu juga** sudah tidak bisa
   dibuka dari Windows (`ls` memberi `-????????`). Jadi bind sehat, yang rusak
   hanya penghapusan sisa sesi sebelumnya. Sesi yang sedang berjalan aman.

**Bukti bahwa ini intersepsi, bukan filesystem rusak** — diuji ulang 2026-08-04
di direktori dan detik yang sama:

| di `%LOCALAPPDATA%\Docker\run` | buat | query | hapus |
|---|---|---|---|
| junction, tag `0xA0000003` | ✅ | ✅ | ✅ |
| AF_UNIX, tag `0x80000023` | — | ❌ 1920 | ❌ 1920 |

Dan Kaspersky memang hidup meski user mengira tidak pernah mengaktifkannya:
KES 12.7.0, layanan `AVP.KES.21.19` Running, driver `KLIF.KES-21-19`, `klflt`,
`klbackupflt`, `klpd`, `klhk`, `klwtp` semuanya Running. Ia **dikelola
terpusat** (`klnagent` + `kladminserver` ikut jalan), jadi kemungkinan besar
policy-nya datang dari admin IT — itu yang menjelaskan kesenjangan antara apa
yang user rasakan dan apa yang berjalan. `afunix.sys` sendiri ada dan Running,
jadi bukan driver yang hilang.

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

**Yang juga berhasil:** pause proteksi Kaspersky. Solusi tetapnya tetap
exclusion untuk `%LOCALAPPDATA%\Docker`, `%LOCALAPPDATA%\docker-secrets-engine`,
dan proses `com.docker.backend.exe` + `Docker Desktop.exe` — belum dikerjakan,
lihat §10. Sapuan WSL di atas adalah obat gejala yang tidak butuh admin;
exclusion adalah satu-satunya yang menghentikan hantunya terbentuk.

Sisa direktori `run.old-*` / `*.stale-*` di `%LOCALAPPDATA%` adalah percobaan
yang gagal. **Sudah dihapus 2026-08-04** lewat sapuan WSL yang sama.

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

**Keputusan user: jangan normalisasi, dan pajang kelemahan ini** sebagai panel
"Keterbatasan Model" di admin dashboard, memakai angka dari
`hasil-kapitalisasi.json` — **jangan diketik ulang.**

Dikunci sebagai test karakterisasi di `tests/test_api.py`, kelas
`TestKeterbatasanTerdokumentasi`. **Jangan "perbaiki" test itu** dengan mengubah
sampelnya — ia sengaja mendokumentasikan kelemahan.

Yang berdiri sendiri dan tidak terpengaruh: keunggulan byte-level terhadap
penyamaran karakter memang terbukti.

```
"sl0t g4c0r m4xwin depo 10rb"                   -> judi 1.0000
"J*D*L online gampang menang, daftar sekarang"  -> judi 0.9999
```

**Konsekuensi untuk seed (tahap 11) — dua aturan sekaligus:**
- komentar **judi** → **huruf kecil**, kalau kapital ia lolos
- komentar **aman** yang menyebut judi/judol → **sentence case**, kalau huruf
  kecil ia justru tertuduh

---

# 7. Lingkungan

| | |
|---|---|
| Node / npm | v24.18.0 / 11.16.0 |
| Python venv | `C:\venvs\bfai-ml` — **di luar repo** (§5.8) |
| Postgres lokal | Docker `localhost:5433`, `bfai:bfai@bfai`, **PostgreSQL 17.10** |
| Next.js dev / ML dev | `localhost:3000` / `localhost:8000` |
| `.env.local` | ada di `apps/web/`, gitignored. `DATABASE_URL` menunjuk **lokal** — URL Neon disimpan user di luar repo |

```bash
docker compose up -d                 # dari root repo

# dari apps/web
npm run dev · npm test · npm run typecheck
npm run db:generate · db:migrate · db:seed · db:studio

# dari services/ml
C:/venvs/bfai-ml/Scripts/python.exe -m uvicorn main:app --reload --port 8000
C:/venvs/bfai-ml/Scripts/python.exe app.py          # + UI Gradio di :7860
RUN_MODEL_TESTS=1 C:/venvs/bfai-ml/Scripts/python.exe -m pytest
```

**Sejak tahap 9, pakai `app.py` — bukan uvicorn.** Composer memanggil API
Gradio, yang hanya ada di `app.py`. Arahkan keduanya ke proses yang sama:

```
ML_SERVICE_URL=http://localhost:7860/api
NEXT_PUBLIC_ML_SPACE_URL=http://localhost:7860
```

Dua alasannya: jatah ZeroGPU kita sendiri (±5/hari) akan habis sebelum satu
komponen selesai diuji kalau dev diarahkan ke Space, dan banner cold start jadi
melaporkan kesiapan proses yang sama dengan yang dipanggil composer. Bentuknya
persis produksi.

Container `bfai-postgres` berjalan; `videos` dan `comments` kosong, siap seed.
Volume `yt-comment-filter-ai_bfai-pgdata` bertahan meski Docker restart.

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
  lib/session-cookies.ts TANPA import — dipakai proxy
  lib/session.ts         JWT (jose). Jangan diimpor dari proxy
  lib/auth.ts            getViewer, getOrCreateGuestUser, bcrypt
  lib/ml.ts              klien layanan ML, penanganan 503 cold start
  lib/validation.ts      batas 512 byte — cermin validate_text() Python
  lib/risk.ts            persen risiko + SAFE/WARNING/DANGEROUS
  lib/api.ts             helper HTTP murni, TANPA import
  lib/guards.ts          requireAdmin
  lib/comments.ts        bentuk komentar + aturan reveal
  app/api/               12 route handler; 3 menyentuh ML:
                         comments (POST), admin/check-text, ml/health

legacy/streamlit/        ARSIP SKRIPSI — jangan diubah sama sekali
```

**Server Component memanggil `db/queries.ts` langsung**, jangan `fetch` ke route
handler sendiri — keduanya di proses yang sama.

---

# 9. Tahap berikutnya — backend sudah beres, mulai dari sini

> **Bagian ini sekarang diringkas oleh spec sesi kelima.** Yang di bawah tetap
> berlaku sebagai sumber aturan §9.0 dan daftar pesan galat ZeroGPU, tapi
> keputusan tahap 9 yang mengikat — routing, cookie `bfai_reveal`, kode galat,
> batas polling, daftar berkas — ada di
> `docs/superpowers/specs/2026-08-03-tahap-9-watch-page-design.md`.
> Kalau keduanya bentrok, **spec yang menang** (ia lebih baru dan disetujui user
> per bagian).

### ⚠️ Tahap 9.0 — Error handling. Kerjakan ini sebagai bagian tahap 9, bukan sesudahnya.

**Instruksi user, 2026-07-31 (sesi keempat), dan ini permintaan langsung:**

> "jika sudah mencapai batas perhari berikan warning jika error inferensinya ada,
> saya ingin error handlingnya ditangani dengan baik, jangan sampai ada infinite
> loop, atau error yang tidak di toast, jika tidak ada error handling untuk kode
> itu, tampilkan saja error beserta deskripsinya, itu lebih baik dari pada diam
> saja di satu page"

Empat aturan yang lahir dari situ, dan semuanya mengikat:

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

### Tahap 9 — UI watch page (bintang utama)

Layout YouTube: player + meta kiri, sidebar rekomendasi kanan, komentar di bawah.

**Moderator's View** — disetujui user lewat mockup, dua keadaan satu toggle:
- **Mati (default):** komentar terblokir jadi satu baris abu-abu
  `🛡️ Komentar disembunyikan oleh sistem moderasi · Tampilkan`
- **Nyala:** kartu bergaris merah kiri, teks diblur (klik untuk buka), badge
  `⚠ JUDI 99.7%` + waktu inferensi. Komentar aman dapat badge hijau.

Preferensi toggle di localStorage. Tema terang/gelap (`next-themes`, ikut sistem),
palet YouTube ada di spec §7.

Banner cold start: cek `/api/ml/health`; kalau `model_loaded` false, tampilkan
pesan dan **nonaktifkan input** — kalau tidak, pengunjung kehilangan ketikannya.
**Membaca komentar tidak boleh bergantung pada layanan ML.** Kalau pengecekan
itu dibuat berulang, baca aturan 3 di §9.0 lebih dulu — dan ingat catatan Neon
di §4: jangan ada polling yang menyentuh database.

Alur composer, sesudah §1: browser memanggil API Gradio Space **langsung**
(`@gradio/client`, endpoint `predict`, argumen `teks`), lalu mengirim hasilnya
ke `POST /api/comments`. Trade-off integritasnya sudah dicatat di §1 — browser
yang melaporkan labelnya sendiri, dan itu bisa dipalsukan.

Mockup yang disetujui ada di `.superpowers/brainstorm/*/content/*.html` (gitignored).

### Tahap 10 — Admin dashboard

Sidebar nav, **Overview di depan**: 4 kartu angka + grafik batang 14 hari + user
paling berisiko. Lalu Model Evaluation (heatmap confusion matrix dari database),
User Risk (**tabel** bisa dicari & disortir, bukan tumpukan kartu), Check Text,
dan **Keterbatasan Model** (§6 — jangan diperhalus jadi basa-basi).

### Tahap 11 — Seed konten

7 video sudah diverifikasi bisa di-embed (oEmbed 200):

| # | Video ID | Channel |
|---|---|---|
| 1 | `PpU1Rxqka5s` | Ferry Irwandi |
| 2 | `HQ8wKKeVMc4` | Neuron |
| 3 | `ng1zfvFFm4s` | CNN Indonesia |
| 4 | `UbdzEsJCB8A` | MALAKA |
| 5 | `K7Dka1s8Bek` | Pertajam Pola Pikir |
| 6 | `MsuHPBsiPok` | CURHAT BANG Denny Sumargo |
| 7 | `kM99uBssHvQ` | tvOneNews |

Judul lengkap di `docs/daftar-video-youtube.txt`.
Thumbnail `https://i.ytimg.com/vi/<id>/mqdefault.jpg` — tidak perlu disimpan.

Aturan: ±40 komentar **dijalankan lewat layanan ML sungguhan** (confidence dan
latency harus asli) · `created_at` **disebar mundur 14 hari** supaya grafik
Overview terisi · semua `is_seed = true` · **dua aturan kapitalisasi di §6 wajib
dipenuhi bersamaan** · profil risiko user bervariasi supaya tabel User Risk berisi.

### Tahap 12 & 14

**12 — E2E Playwright**, satu alur: buka watch page → kirim komentar judol →
tidak muncul di daftar publik → nyalakan Moderator's View → muncul sebagai kartu
merah berskor.

**14 — README Inggris + screenshot.** README akar sekarang versi sementara
bertanda *work in progress*, sudah memuat temuan shortcut learning — **jangan
dihapus saat menulis ulang, itu bagian terkuatnya.**

---

# 10. Yang hanya bisa dikerjakan user

| | Status |
|---|---|
| Docker Desktop · daftar video · keputusan normalisasi · rate limit · strategi repo | ✅ selesai |
| Cek pricing HF | ✅ Docker berbayar, Gradio hanya ZeroGPU |
| Cek pricing Neon & Vercel | ✅ selesai, angkanya di §4 |
| Akun Neon + `DATABASE_URL` | ✅ **selesai**, sudah migrasi + seed |
| Buat Space + Secret + token | ✅ selesai (Space kini `RUNTIME_ERROR`) |
| Hapus Variable `ML_DEVICE` di Space | ✅ selesai 2026-07-31, dikonfirmasi lewat `diag` |
| **Exclusion Kaspersky untuk Docker** | ⬜ **belum** — Docker sekarang hanya jalan selama proteksi di-pause, dan itu sementara. Perlu exclusion tetap untuk `%LOCALAPPDATA%\Docker`, `%LOCALAPPDATA%\docker-secrets-engine`, proses `com.docker.backend.exe` + `Docker Desktop.exe`. Rinciannya §5.11. Kalau KES-nya dikelola admin IT, harus lewat mereka |
| Akun **Vercel**, root dir `apps/web` | ⬜ belum — **tunggu tahap 9**. `ML_SERVICE_URL` harus berakhiran `/api`, **dan `ML_API_KEY` wajib diisi** — Space produksi memakainya. Kalau terlewat gejalanya menipu: komentar pengunjung tetap jalan (jalur browser tidak lewat situ), tapi admin Check Text mati sendirian |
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
- **Cold start ±40 detik masih perkiraan.** Angka 2.8 detik lokal tidak mewakili
  — di lokal model sudah ter-cache di disk.
- **Latensi inferensi**: sesi ini mengukur **1.8–7.5 detik** di CPU laptop,
  lebih lambat dari 0.4–2.4 detik yang tercatat sesi sebelumnya. Ukur ulang di
  lingkungan produksi, jangan pakai angka lama.
