---
title: Byte Filter AI Inference
emoji: 🛡️
colorFrom: red
colorTo: gray
sdk: gradio
sdk_version: 5.50.0
python_version: '3.12'
app_file: app.py
pinned: false
license: mit
short_description: Deteksi spam judi online pada komentar YouTube dengan ByT5
---

<!--
Dua field di atas ditulis sengaja dan jangan diubah tanpa menguji ulang:

- `sdk_version: 5.50.0` — HF menawarkan 6.x sebagai default, tapi Gradio 6
  menghapus `theme=` dari konstruktor `gr.Blocks()`, yang dipakai `app.py`.
  Angka ini cocok dengan pin `gradio>=5.50,<6` di requirements.txt — ubah
  keduanya bersamaan.
- `python_version: '3.12'` — hardware ZeroGPU hanya mendukung Python 3.12.12
  dan 3.10.13. Tanpa field ini, versi yang dipakai tidak dijamin.
-->


# Byte Filter AI — Inference Service

Layanan inferensi untuk deteksi promosi judi online pada komentar YouTube
berbahasa Indonesia. Stateless: menerima teks, mengembalikan label, skor
keyakinan, dan latensi. Tidak menyentuh database.

Model: [`Antonius38/model_ByT5_small_YTcomment`](https://huggingface.co/Antonius38/model_ByT5_small_YTcomment)
(ByT5-small fine-tuned, byte-level).

## Tiga cara memanggilnya

| Cara | Alamat | Kuota GPU dipotong dari |
|---|---|---|
| API Gradio (`predict`) | `/gradio_api/…` | **pemanggilnya sendiri** |
| FastAPI | `/api/predict` | Space |
| UI di halaman ini | — | pengunjung yang membukanya |

Perbedaan kolom terakhir itu bukan detail teknis, melainkan alasan keseluruhan
rancangan ini. Penjadwal ZeroGPU menentukan kuota siapa yang dipotong dari
header `X-IP-Token`, dan header itu hanya sampai ke `spaces` lewat `gr.Request`
milik event Gradio. Panggilan HTTP biasa ke `/api/predict` tidak membawanya,
sehingga yang terpotong adalah jatah Space — satu jatah untuk seluruh dunia.

Karena itu **browser pengunjung** yang memanggil API Gradio, bukan server web
yang memanggil atas nama semua orang. Tiap orang membawa jatahnya sendiri.

Dari JavaScript, pakai `@gradio/client`, bukan endpoint `/gradio_api/call/…`
mentah: jalur `call` membuang pesan error (`event: error` dengan `data: null`),
sedangkan `@gradio/client` memakai `/queue/data` yang membawa pesannya utuh —
termasuk "You have exceeded your ZeroGPU quota", satu-satunya pesan yang paling
perlu dibaca pengunjung.

```js
import { Client } from "@gradio/client";

const client = await Client.connect("Antonius38/byte-filter-ai");
const { data } = await client.predict("/predict", {
  teks: "main di gacor188 depo 10rb langsung wd jutaan",
});
// data[0] === { label, confidence, latency_ms, model_id, raw }
```

## Endpoint HTTP

Semuanya berada di bawah `/api` saat berjalan di Space (Gradio memegang root),
dan di root saat dijalankan sebagai FastAPI murni.

### `GET /health`

Selalu merespons cepat, termasuk saat model masih dimuat. Frontend memakainya
untuk menampilkan banner cold start.

```json
{
  "status": "ok",
  "model_loaded": true,
  "model_id": "Model_ByT5_v1",
  "hf_repo": "Antonius38/model_ByT5_small_YTcomment",
  "device": "cpu",
  "max_input_bytes": 512,
  "load_error": null
}
```

### `POST /predict`

```bash
curl -X POST http://localhost:8000/predict \
  -H "Content-Type: application/json" \
  -d '{"text":"MAIN DI GACOR188 DEPO 10RB LANGSUNG WD JUTAAN"}'
```

```json
{
  "label": "judi",
  "confidence": 0.9971,
  "latency_ms": 842,
  "model_id": "Model_ByT5_v1",
  "raw": "judi"
}
```

| Kode | Arti |
|---|---|
| `400` | Teks kosong, atau melebihi 512 byte UTF-8 |
| `401` | `X-API-Key` salah (hanya bila `ML_API_KEY` di-set) |
| `503` | Model belum selesai dimuat atau gagal dimuat; di Space juga saat kuota GPU habis atau tidak ada GPU bebas |

## Variabel lingkungan

| Nama | Default | Keterangan |
|---|---|---|
| `HF_REPO` | `Antonius38/model_ByT5_small_YTcomment` | Repo model di HF Hub |
| `MODEL_ID` | `Model_ByT5_v1` | Ikut tersimpan bersama setiap prediksi |
| `HF_SUBFOLDER` | *(mengikuti `MODEL_ID`)* | Subfolder tempat `config.json` berada di repo HF |
| `ML_API_KEY` | *(kosong)* | Bila di-set, `/predict` mewajibkan header `X-API-Key` |
| `ML_DEVICE` | *(deteksi otomatis)* | Memaksa device. **Jangan dipasang di Space ZeroGPU** — lihat di bawah |
| `ZEROGPU_DURATION` | `10` | Detik GPU yang dipesan per panggilan. Bukan pengungkit kuota — batas pengunjung anonim berupa jumlah run |
| `TORCH_NUM_THREADS` | `2` | Menyesuaikan 2 vCPU di HF Spaces gratis |

### Kenapa `ML_DEVICE` harus kosong di Space

Di ZeroGPU, `spaces` menambal PyTorch sehingga `torch.cuda.is_available()`
bernilai `True` sejak awal dan seluruh operasi CUDA di proses utama hanya
*diemulasikan* — tensor tetap di RAM. Yang memindahkannya ke GPU sungguhan
adalah `@spaces.GPU` pada `infer()`, tepat saat dipanggil.

Jadi deteksi otomatis sudah memberi jawaban yang benar (`cuda`), dan memasang
`ML_DEVICE=cpu` justru merugikan: model tetap di CPU sementara kuota GPU tetap
terpotong setiap panggilan. Layanan mencatat peringatan bila kombinasi itu
terdeteksi.

## Dua titik masuk

| Titik masuk | Isi | Dipakai untuk |
|---|---|---|
| `main:app` | FastAPI murni — `/health`, `/predict` | Lokal, Cloud Run, Docker |
| `app.py` | Gradio (UI + API) di root, `main.app` di `/api` | HuggingFace Spaces |

`app.py` **tidak menulis ulang satu endpoint pun** — `main.app` dipasang apa
adanya sebagai sub-aplikasi, jadi kontrak di tabel atas berlaku di kedua jalur.

### Kenapa `demo.launch()`, bukan `mount_gradio_app()`

Versi sebelumnya membalik arah pemasangannya: UI Gradio dipasang ke dalam
`main.app`, lalu dijalankan dengan uvicorn. Bentuk itu tidak bisa dipakai di
ZeroGPU. Di `spaces/zero/__init__.py`, fungsi `startup()` — yang melaporkan ke
HuggingFace bahwa Space ini punya fungsi GPU, sekaligus memaketkan bobot model
untuk dipindahkan ke GPU — dipasang lewat `gradio.one_launch()`, yang menambal
`gr.Blocks.launch`. `mount_gradio_app()` tidak pernah memanggil `launch()`,
sehingga laporan itu tidak pernah terkirim dan Space berhenti dengan:

```
RUNTIME_ERROR: No @spaces.GPU function detected during startup
```

Karena Gradio kini memegang root, jebakan lama soal `GET /` milik `main.py`
yang menutupi UI **tidak berlaku lagi** — route itu sekarang ada di `/api/`.

### Kenapa SSR dimatikan

HuggingFace menyalakan `GRADIO_SSR_MODE` di Spaces. Dalam mode itu Gradio
memasang middleware yang mem-proxy **setiap** request ke server Node kecuali
path-nya ada di `INTERNAL_ROUTES` (`gradio_api`, `config`, `assets`, …), dan
middleware berjalan **sebelum** routing — sehingga `/api` tidak pernah sampai.

Gejalanya khas dan pantas dikenali: `GET /api/health` menjawab halaman HTML
sementara `POST /api/predict` tetap tembus, karena server Node melempar balik
POST yang tidak dikenalnya ke Python. `app.py` karena itu memaksa
`GRADIO_SSR_MODE=false` di level modul. Yang hilang cuma render sisi-server
untuk halaman ini.

### Endpoint `diag`

Ada satu endpoint Gradio tambahan, `diag`, yang melaporkan keadaan proses:
versi Gradio dan torch, device, `ssr_mode`, env yang relevan, dan route
teratas. Ia ada karena jalur `gradio_api` selalu lolos dari middleware apa pun
— jadi ia tetap terjangkau justru ketika `/api` tidak, dan itulah satu-satunya
cara melihat ke dalam Space tanpa akses log.

### Kenapa Gradio, bukan Docker

Rencana semula memakai SDK Docker. Pada 2026-07-31 HuggingFace menjadikan SDK
Docker berbayar (butuh PRO), sementara Gradio tetap gratis — dikonfirmasi
langsung di halaman pembuatan Space. `Dockerfile` sengaja **tidak dihapus**: ia
tetap jalur yang dipakai kalau nanti pindah ke Cloud Run atau HF PRO. Karena
jalur itu tanpa GPU, `--extra-index-url` wheel CPU dipasang di Dockerfile,
bukan di `requirements.txt` yang kini harus menghasilkan torch ber-CUDA.

## Menjalankan lokal

```bash
pip install -r requirements-dev.txt

uvicorn main:app --reload --port 8000   # FastAPI saja
python app.py                           # seperti di Space: UI :7860, API :7860/api
```

`app.py` memuat model **sebelum** server berdiri (syarat ZeroGPU), jadi ia diam
beberapa detik dulu. `uvicorn main:app` tetap memuat di latar belakang, dan
`/health` menjawab sejak detik pertama.

Pemuatan pertama mengunduh model ±1.1 GB dari HF Hub. Di dalam image Docker,
model sudah di-cache saat build sehingga startup jauh lebih cepat.

> **Catatan soal struktur repo model.** File model tidak berada di root repo HF,
> melainkan di dalam folder `Model_ByT5_v1/`. Karena itu `from_pretrained()`
> dipanggil dengan `subfolder=`. Tanpa itu, transformers gagal dengan pesan
> `Unrecognized model ... Should have a model_type key in its config.json`,
> yang menyesatkan karena `config.json`-nya sebenarnya ada — hanya tidak di root.

## Test

```bash
pytest                      # hanya test yang tidak butuh model
RUN_MODEL_TESTS=1 pytest    # termasuk inferensi sungguhan (butuh unduh model)
```
