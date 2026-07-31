"""Titik masuk HuggingFace Space (SDK: gradio), berjalan di hardware ZeroGPU.

Kenapa file ini ada
-------------------
Rencana semula men-deploy layanan ini sebagai Space ber-SDK Docker. Pada
2026-07-31 HuggingFace menjadikan SDK Docker berbayar (butuh PRO), dan pada
SDK Gradio yang gratis satu-satunya hardware yang tersisa adalah **ZeroGPU**
(`cpu-basic` juga terkunci di balik PRO). `Dockerfile` tidak dibuang — ia tetap
jalur untuk Cloud Run atau HF PRO — tapi jalur utamanya sekarang lewat sini.

Kenapa `demo.launch()`, bukan `mount_gradio_app()`
--------------------------------------------------
Versi sebelumnya memasang UI Gradio ke dalam `main.app` lalu menjalankannya
dengan uvicorn. Bentuk itu **tidak bisa dipakai di ZeroGPU**, dan alasannya
bukan dugaan — terbaca di sumber paket `spaces` 0.51.1:

    spaces/zero/__init__.py     gradio.one_launch(startup)
    spaces/zero/gradio.py       one_launch() menambal gr.Blocks.launch

`startup()` itulah yang mengirim laporan ke HF ("Space ini punya fungsi GPU")
sekaligus memaketkan bobot model untuk dipindahkan ke GPU nanti. Ia hanya
berjalan **dari dalam `gr.Blocks.launch()`**. `mount_gradio_app()` tidak pernah
memanggil `launch()`, jadi laporannya tidak pernah terkirim dan Space berhenti
dengan `RUNTIME_ERROR: No @spaces.GPU function detected during startup` —
persis pesan yang muncul di percobaan pertama.

Karena itu arahnya dibalik: Gradio yang memegang server, dan FastAPI dari
`main.py` dipasang sebagai sub-aplikasi di `/api`. Tidak ada satu endpoint pun
yang ditulis ulang; kontrak yang diuji di tahap 8 tetap sama, hanya bergeser
awalannya:

    /api/health    /api/predict    /api/docs

Konsekuensinya `ML_SERVICE_URL` di Vercel harus berakhiran `/api`.

Kuota GPU dihitung per pemanggil
--------------------------------
Inilah yang membuat demo publik gratis ini masuk akal. `client.schedule()` di
`spaces` membaca header `X-IP-Token` dari `gr.Request` milik event Gradio yang
sedang berjalan; token itu yang menentukan kuota siapa yang dipotong. Kalau
tidak ada token (mis. panggilan langsung ke `/api/predict` dari server), yang
terpotong adalah kuota Space — satu jatah untuk seluruh dunia.

Maka **browser pengunjung yang harus memanggil Space**, lewat API Gradio di
`/gradio_api/call/predict` (dibuka oleh `gr.api()` di bawah). Tiap orang
membawa jatahnya sendiri, dan CORS-nya aman: middleware Gradio memantulkan
Origin apa pun selama host-nya bukan localhost — juga terbaca di sumbernya,
`gradio/route_utils.py`, `CustomCORSMiddleware.is_valid_origin`.

Menjalankan lokal:
    python app.py       # UI di :7860, API FastAPI di :7860/api
"""

from __future__ import annotations

import logging
import os

import gradio as gr
from starlette.routing import Mount

# `main` mengimpor `spaces` sebelum torch — syarat ZeroGPU, lihat komentar di
# sana. Impor ini karena itu harus tetap yang pertama menyentuh torch.
import main as ml
from main import MODEL_ID, infer, predictor
from predictor import MAX_INPUT_BYTES, ValidationError, validate_text

logger = logging.getLogger(__name__)

# Space memakai 7860.
PORT = int(os.getenv("PORT", "7860"))

# SSR dimatikan di level modul, bukan lewat argumen `launch()`, supaya berlaku
# juga seandainya suatu saat bukan `main()` yang memanggil launch.
#
# HF menyalakan GRADIO_SSR_MODE di Spaces. Dalam mode itu Gradio memasang
# middleware `conditional_routing_middleware` yang mem-proxy SETIAP request ke
# server Node kecuali path-nya ada di `INTERNAL_ROUTES` (gradio_api, config,
# assets, …). Middleware berjalan sebelum routing, jadi `/api` tidak akan pernah
# sampai ke kita — tepatnya yang terjadi di Space: `/api/health` (GET) menjawab
# halaman HTML sementara `/api/predict` (POST) tetap tembus, karena server Node
# melempar balik POST yang tidak dikenalnya ke Python.
#
# Yang dikorbankan cuma render sisi-server untuk halaman Space ini. Halaman
# utama portfolio ada di Vercel; halaman ini playground, dan SEO-nya tidak
# sepadan dengan kehilangan endpoint mesin.
os.environ["GRADIO_SSR_MODE"] = "false"

# Model dimuat di sini, di level modul dan di thread utama — dua-duanya wajib
# di ZeroGPU:
#
# - level modul, karena `startup()` memaketkan bobot ke disk saat `launch()`
#   dipanggil; apa pun yang belum ada saat itu ikut ter-fork mentah-mentah ke
#   worker GPU dan memakan RAM dua kali.
# - thread utama, karena tambalan CUDA milik `spaces` dipasang lewat
#   TorchFunctionMode/TorchDispatchMode yang **thread-local**. Memuat model ke
#   "cuda" dari thread latar seperti versi sebelumnya akan lolos dari tambalan
#   itu dan menabrak CUDA sungguhan, yang di proses utama tidak ada.
#
# Harganya: Space baru menerima request setelah bobotnya siap. Itu justru lebih
# jujur daripada endpoint hidup yang menolak semua permintaan.
predictor.load()
if predictor.load_error:
    logger.error("Model gagal dimuat: %s", predictor.load_error)


def _skor(hasil) -> dict[str, float]:
    """Ubah satu confidence jadi dua batang yang terbaca di UI.

    Confidence yang dikembalikan model berlaku untuk label yang dipilihnya.
    Sisanya diberikan ke label lawan supaya terbaca sebagai dua kemungkinan,
    bukan satu angka menggantung.
    """
    lain = 1.0 - hasil.confidence
    if hasil.label == "judi":
        return {"judi": hasil.confidence, "aman": lain}
    return {"aman": hasil.confidence, "judi": lain}


def _periksa(teks: str):
    """Validasi + inferensi. Dipakai bersama oleh UI dan endpoint API."""
    try:
        teks = validate_text(teks)
    except ValidationError as exc:
        raise gr.Error(str(exc)) from exc

    if not predictor.is_loaded:
        if predictor.load_error:
            raise gr.Error(f"Model gagal dimuat: {predictor.load_error}")
        raise gr.Error("Model masih dimuat. Coba lagi sebentar.")

    return infer(teks)


def klasifikasi(teks: str) -> tuple[dict[str, float], str]:
    """Handler UI Gradio."""
    hasil = _periksa(teks)
    keterangan = f"{hasil.latency_ms} ms · {MODEL_ID} · {predictor.device}"
    return _skor(hasil), keterangan


def prediksi(teks: str) -> dict:
    """Endpoint API untuk dipanggil browser pengunjung.

    Bentuk keluarannya sengaja dibuat sama persis dengan `POST /predict` di
    `main.py`, supaya sisi web punya satu bentuk data saja untuk diurus,
    dari mana pun jawabannya datang.
    """
    hasil = _periksa(teks)
    return {
        "label": hasil.label,
        "confidence": hasil.confidence,
        "latency_ms": hasil.latency_ms,
        "model_id": MODEL_ID,
        "raw": hasil.raw,
    }


def diagnostik() -> dict:
    """Laporkan keadaan proses ini apa adanya."""
    import torch

    rute = [
        getattr(r, "path", str(r))
        for r in demo.app.router.routes[:6]
    ] if getattr(demo, "app", None) is not None else ["(app belum ada)"]

    return {
        "gradio": gr.__version__,
        "torch": torch.__version__,
        "torch_cuda": torch.version.cuda,
        "cuda_available": torch.cuda.is_available(),
        "device": predictor.device,
        "model_loaded": predictor.is_loaded,
        "ssr_mode": getattr(demo, "ssr_mode", None),
        "node_process": getattr(demo, "node_process", None) is not None,
        "env_ssr": os.getenv("GRADIO_SSR_MODE"),
        "env_zero_gpu": os.getenv("SPACES_ZERO_GPU"),
        "env_ml_device": os.getenv("ML_DEVICE"),
        "main_dijalankan": _MAIN_DIJALANKAN,
        "enam_route_pertama": rute,
    }


# Ditandai di main(); memberi tahu apakah runner HF menjalankan berkas ini
# sebagai skrip atau mengimpornya lalu memanggil launch() sendiri.
_MAIN_DIJALANKAN = False


# Contoh-contoh ini bukan hiasan: tiga yang pertama memperlihatkan keunggulan
# byte-level terhadap penyamaran karakter, dan dua terakhir memperlihatkan
# kelemahan kapitalisasi yang didokumentasikan di HANDOFF §6. Kapitalisasinya
# disengaja — versi berkapital dari komentar judi lolos dari model, dan versi
# huruf kecil dari komentar edukatif justru tertuduh.
CONTOH = [
    ["sl0t g4c0r m4xwin depo 10rb"],
    ["j*d*l online gampang menang, daftar sekarang"],
    ["main di gacor188 depo 10rb langsung wd jutaan link di bio"],
    ["Terima kasih sudah mengedukasi soal bahaya judol"],
    ["Bagian menit 4:20 tolong dibahas lebih detail dong"],
]

with gr.Blocks(title="Byte Filter AI", theme=gr.themes.Soft()) as demo:
    gr.Markdown(
        f"""
        # 🛡️ Byte Filter AI

        Deteksi promosi judi online pada komentar YouTube berbahasa Indonesia,
        memakai **ByT5** — model yang membaca teks sebagai **byte**, bukan token
        kata. Karena itu penyamaran karakter khas spam judol (`sl0t`, `g4c0r`,
        `j*d*l`, sisipan emoji) tidak menolong si pengirim.

        Layanan ini stateless dan tidak menyentuh database. Endpoint mesinnya:
        [`GET /api/health`](/api/health) · `POST /api/predict` ·
        [dokumentasi OpenAPI](/api/docs) · dan API Gradio `predict` di tombol
        **Use via API** di bawah.

        > ⚠️ **Kelemahan yang sengaja tidak disembunyikan.** Model ini memakai
        > jalan pintas: satu huruf kapital di awal kalimat bisa membalik
        > keputusannya untuk teks apa pun. Akurasi 99.7% berlaku pada test set,
        > bukan pada komentar yang diketik orang sungguhan. Coba kirim teks yang
        > sama dua kali — sekali huruf kecil, sekali berkapital.

        Batas masukan {MAX_INPUT_BYTES} byte UTF-8.
        """
    )

    with gr.Row():
        with gr.Column(scale=3):
            masukan = gr.Textbox(
                label="Komentar",
                placeholder="Tempel komentar YouTube di sini…",
                lines=4,
                max_length=MAX_INPUT_BYTES,
            )
            kirim = gr.Button("Periksa", variant="primary")
        with gr.Column(scale=2):
            keluaran = gr.Label(label="Hasil", num_top_classes=2)
            meta = gr.Markdown()

    gr.Examples(examples=CONTOH, inputs=masukan)

    kirim.click(klasifikasi, inputs=masukan, outputs=[keluaran, meta])
    masukan.submit(klasifikasi, inputs=masukan, outputs=[keluaran, meta])

    # Endpoint inilah yang dipanggil composer di sisi web. `gr.api` membuka
    # fungsi biasa sebagai API tanpa komponen UI, dan tipenya diturunkan dari
    # anotasi fungsi — bukan dari komponen. Nama "predict" dikunci di sini
    # karena sisi web memanggilnya lewat nama.
    gr.api(
        prediksi,
        api_name="predict",
        api_description="Klasifikasi satu komentar: judi atau aman.",
    )

    # Endpoint diagnostik. Ada karena `/api/...` sempat menjawab HTML di Space
    # padahal benar di lokal, dan tidak ada cara lain melihat ke dalam proses
    # yang berjalan di sana tanpa akses log. Jalur `gradio_api` selalu lolos
    # dari middleware apa pun yang mungkin dipasang Gradio, jadi ia tetap
    # terjangkau justru ketika `/api` tidak.
    gr.api(
        diagnostik,
        api_name="diag",
        api_description="Keadaan proses: versi, device, route yang terpasang.",
    )


def main() -> None:
    global _MAIN_DIJALANKAN
    _MAIN_DIJALANKAN = True

    # prevent_thread_lock supaya sub-aplikasi FastAPI bisa dipasang sesudah
    # server berdiri — `demo.app` baru ada setelah launch().
    #
    # show_error=True: tanpa ini Gradio mengirim `event: error` dengan data
    # null, sehingga pesan validasi ("Teks terlalu panjang…") hilang sebelum
    # sampai ke pengunjung. Layanan ini tidak punya rahasia untuk dibocorkan
    # lewat pesan error — semua jalur error-nya berasal dari validate_text().
    #
    # ssr_mode=False mengulang env di atas dengan sengaja: yang di atas menjaga
    # kalau bukan fungsi ini yang memanggil launch, yang di sini membuat
    # syaratnya terbaca di tempat ia berlaku.
    demo.launch(
        server_name="0.0.0.0",
        server_port=PORT,
        prevent_thread_lock=True,
        show_api=True,
        show_error=True,
        ssr_mode=False,
    )
    # Disisipkan di posisi 0, bukan `demo.app.mount()` yang menaruhnya di akhir:
    # Gradio mendaftarkan catch-all `GET /{path:path}` untuk SPA-nya, dan
    # Starlette memilih route pertama yang cocok.
    demo.app.router.routes.insert(0, Mount("/api", app=ml.app))
    demo.block_thread()


if __name__ == "__main__":
    main()
