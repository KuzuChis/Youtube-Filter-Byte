# Versi Asli Skripsi — Streamlit

Folder ini berisi **kode asli Tugas Akhir / Skripsi** apa adanya, tanpa satu baris pun diubah.
Ia diarsipkan di sini saat aplikasi dibangun ulang sebagai **Byte Filter AI** (Next.js + FastAPI).

Jangan ubah isi folder ini. Ini artefak akademik — kode yang benar-benar diuji dan
dipertanggungjawabkan saat sidang.

## Isi

```
src/
├── app.py             entry point Streamlit + routing session_state
├── auth.py            autentikasi & seluruh query Supabase
├── model_handler.py   loading & inferensi ByT5
├── pages.py           semua halaman UI (Login, Register, Admin, User)
├── style.css          styling bergaya YouTube
└── assets/userIcon.jpg
requirements.txt
```

## Menjalankan

Butuh file `.env` di root project berisi `SUPABASE_URL` dan `SUPABASE_KEY`, model
fine-tuned di `model/<model-id>/`, lalu dijalankan **dari root project**:

```bash
pip install -r legacy/streamlit/requirements.txt
streamlit run legacy/streamlit/src/app.py
```

Catatan: `pages.py` memuat CSS lewat path relatif `src/style.css`, dan `model_handler.py`
mencari model di `model/<id>`. Kedua path itu relatif terhadap direktori kerja saat
dijalankan, jadi path di atas perlu disesuaikan bila dijalankan dari lokasi lain.

## Kenapa dibangun ulang

Skripsi sudah selesai. Pembangunan ulang bertujuan menjadikannya karya portfolio:
live demo yang bisa diklik siapa saja, tampilan yang meyakinkan sebagai tiruan YouTube,
dan yang terpenting — **membuat kerja AI-nya terlihat**. Di versi ini komentar judi
hilang diam-diam, sehingga pengunjung tidak melihat apa pun terjadi.

Rancangan versi baru: [`docs/superpowers/specs/2026-07-30-byte-filter-ai-portfolio-redesign-design.md`](../../docs/superpowers/specs/2026-07-30-byte-filter-ai-portfolio-redesign-design.md)
