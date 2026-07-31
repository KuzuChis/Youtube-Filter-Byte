"""Byte Filter AI — layanan inferensi.

Stateless: menerima teks, mengembalikan label + confidence + latensi.
Tidak mengenal database. Next.js yang memutuskan apa yang disimpan.

Jalankan lokal:
    uvicorn main:app --reload --port 8000
"""

from __future__ import annotations

import logging
import os
from contextlib import asynccontextmanager

# `spaces` sengaja diimpor paling awal, sebelum torch.
#
# Di HF Spaces ZeroGPU, paket ini menambal PyTorch supaya seluruh operasi CUDA
# di proses utama hanya *diemulasikan* — tensor sebenarnya tetap di RAM sampai
# ada fungsi ber-dekorator `@spaces.GPU` yang dipanggil. Kalau ada kode CUDA
# yang berjalan sebelum tambalan itu terpasang, `spaces` mengangkat
# RuntimeError: "CUDA has been initialized before importing the `spaces`
# package." Karena itu urutannya bukan selera, melainkan syarat.
#
# Di luar ZeroGPU (lokal, Docker, Cloud Run) paket ini tidak melakukan apa pun:
# `@spaces.GPU` mengembalikan fungsi aslinya tanpa perubahan. Sudah diperiksa
# langsung di sumbernya — `zero/decorator.py`, `if not Config.zero_gpu: return task`.
import spaces
import torch
from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from predictor import (
    MAX_INPUT_BYTES,
    Prediction,
    Predictor,
    ValidationError,
    validate_text,
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)

HF_REPO = os.getenv("HF_REPO", "Antonius38/model_ByT5_small_YTcomment")
MODEL_ID = os.getenv("MODEL_ID", "Model_ByT5_v1")

# File model berada di dalam subfolder pada repo HF, bukan di root.
# Default-nya mengikuti MODEL_ID karena nama foldernya memang sama.
HF_SUBFOLDER = os.getenv("HF_SUBFOLDER", MODEL_ID)

# Bila di-set, setiap request ke /predict wajib menyertakan header X-API-Key.
# Dibiarkan kosong saat pengembangan lokal.
ML_API_KEY = os.getenv("ML_API_KEY", "")

# HF Spaces gratis hanya punya 2 vCPU. Membatasi thread mencegah torch
# menghabiskan waktu untuk koordinasi antar-thread pada input sependek komentar.
torch.set_num_threads(int(os.getenv("TORCH_NUM_THREADS", "2")))

# Lama pemakaian GPU yang dipesan ke penjadwal ZeroGPU untuk satu panggilan.
# Ini bukan timeout melainkan *jatah yang dipotong dari kuota pemanggil*, jadi
# angkanya berpengaruh langsung ke berapa kali seorang pengunjung bisa mencoba
# demo dalam sehari (tamu tanpa akun HF: 2 menit/hari).
#
# Diukur di Space sungguhan (A10G, 2026-07-31): panggilan pertama yang ikut
# memindahkan bobot ke GPU **521 ms**, panggilan berikutnya di worker yang sama
# **33 ms**. 10 detik memberi kelonggaran ~20x terhadap kasus terburuk yang
# terukur, sekaligus menyisakan jauh lebih banyak percobaan per pengunjung
# daripada angka 20 yang semula ditebak.
GPU_DURATION = int(os.getenv("ZEROGPU_DURATION", "10"))

predictor = Predictor(hf_repo=HF_REPO, model_id=MODEL_ID, subfolder=HF_SUBFOLDER)


@spaces.GPU(duration=GPU_DURATION)
def infer(text: str) -> Prediction:
    """Satu-satunya pintu menuju model. Panggil validate_text() lebih dulu.

    Di ZeroGPU, dekorator memindahkan pemanggilan ini ke proses terpisah yang
    benar-benar memegang GPU, lalu mengembalikan hasilnya lewat pickle —
    karena itu ia mengembalikan `Prediction` (dataclass level-modul, aman
    di-pickle), bukan objek torch.

    Di luar ZeroGPU dekoratornya tidak aktif dan ini sekadar pemanggilan biasa.
    Jadi `predictor.predict()` **tidak boleh** dipanggil langsung dari route
    mana pun: di Space, tensor di proses utama cuma emulasi.
    """
    return predictor.predict(text)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Dimuat di latar belakang supaya /health langsung merespons saat Space
    # baru bangun dari tidur — frontend memakainya untuk banner cold start.
    predictor.load_in_background()
    yield


app = FastAPI(
    title="Byte Filter AI — Inference Service",
    description="Deteksi promosi judi online pada komentar YouTube berbahasa Indonesia.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


def require_api_key(x_api_key: str | None = Header(default=None)) -> None:
    if ML_API_KEY and x_api_key != ML_API_KEY:
        raise HTTPException(status_code=401, detail="API key tidak valid.")


class PredictRequest(BaseModel):
    text: str = Field(..., description="Teks komentar yang akan diperiksa.")


class PredictResponse(BaseModel):
    label: str = Field(..., description='"judi" atau "aman"')
    confidence: float
    latency_ms: int
    model_id: str
    raw: str = Field(..., description="Keluaran mentah model sebelum dinormalkan.")


class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    model_id: str
    hf_repo: str
    device: str
    max_input_bytes: int
    load_error: str | None = None


@app.get("/", include_in_schema=False)
def root(request: Request) -> dict[str, str]:
    # root_path terisi saat aplikasi ini dipasang sebagai sub-aplikasi (di Space
    # ia ada di /api), kosong saat berdiri sendiri. Tanpa ini, penunjuk arahnya
    # menunjuk ke alamat yang tidak ada di salah satu dari dua jalur itu.
    base = request.scope.get("root_path", "")
    return {
        "service": "Byte Filter AI — Inference Service",
        "docs": f"{base}/docs",
        "health": f"{base}/health",
    }


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    """Selalu merespons cepat, bahkan saat model masih dimuat."""
    return HealthResponse(
        status="ok",
        model_loaded=predictor.is_loaded,
        model_id=MODEL_ID,
        hf_repo=HF_REPO,
        device=predictor.device,
        max_input_bytes=MAX_INPUT_BYTES,
        load_error=predictor.load_error,
    )


@app.post(
    "/predict",
    response_model=PredictResponse,
    dependencies=[Depends(require_api_key)],
)
def predict(body: PredictRequest) -> PredictResponse:
    try:
        text = validate_text(body.text)
    except ValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    if not predictor.is_loaded:
        if predictor.load_error:
            raise HTTPException(
                status_code=503,
                detail=f"Model gagal dimuat: {predictor.load_error}",
            )
        raise HTTPException(
            status_code=503,
            detail="Model sedang dimuat. Coba lagi sebentar.",
        )

    try:
        result = infer(text)
    except Exception as exc:  # noqa: BLE001
        # Di ZeroGPU, kegagalan yang paling sering di sini bukan bug melainkan
        # keadaan operasional: kuota GPU pemanggil habis, atau tidak ada GPU
        # yang bebas. Keduanya sementara, jadi 503 — sama seperti model yang
        # belum selesai dimuat — bukan 500.
        logger.exception("Inferensi gagal")
        raise HTTPException(status_code=503, detail=f"Inferensi gagal: {exc}") from exc

    return PredictResponse(
        label=result.label,
        confidence=result.confidence,
        latency_ms=result.latency_ms,
        model_id=MODEL_ID,
        raw=result.raw,
    )
