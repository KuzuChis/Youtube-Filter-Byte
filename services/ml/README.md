---
title: Byte Filter AI Inference
emoji: 🛡️
colorFrom: red
colorTo: gray
sdk: docker
app_port: 7860
pinned: false
license: mit
---

# Byte Filter AI — Inference Service

Layanan inferensi untuk deteksi promosi judi online pada komentar YouTube
berbahasa Indonesia. Stateless: menerima teks, mengembalikan label, skor
keyakinan, dan latensi. Tidak menyentuh database.

Model: [`Antonius38/model_ByT5_small_YTcomment`](https://huggingface.co/Antonius38/model_ByT5_small_YTcomment)
(ByT5-small fine-tuned, byte-level).

## Endpoint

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
| `503` | Model belum selesai dimuat, atau gagal dimuat |

## Variabel lingkungan

| Nama | Default | Keterangan |
|---|---|---|
| `HF_REPO` | `Antonius38/model_ByT5_small_YTcomment` | Repo model di HF Hub |
| `MODEL_ID` | `Model_ByT5_v1` | Ikut tersimpan bersama setiap prediksi |
| `HF_SUBFOLDER` | *(mengikuti `MODEL_ID`)* | Subfolder tempat `config.json` berada di repo HF |
| `ML_API_KEY` | *(kosong)* | Bila di-set, `/predict` mewajibkan header `X-API-Key` |
| `TORCH_NUM_THREADS` | `2` | Menyesuaikan 2 vCPU di HF Spaces gratis |

## Menjalankan lokal

```bash
pip install -r requirements-dev.txt
uvicorn main:app --reload --port 8000
```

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
