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

import torch
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from predictor import MAX_INPUT_BYTES, Predictor, ValidationError, validate_text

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

predictor = Predictor(hf_repo=HF_REPO, model_id=MODEL_ID, subfolder=HF_SUBFOLDER)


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
def root() -> dict[str, str]:
    return {
        "service": "Byte Filter AI — Inference Service",
        "docs": "/docs",
        "health": "/health",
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

    result = predictor.predict(text)
    return PredictResponse(
        label=result.label,
        confidence=result.confidence,
        latency_ms=result.latency_ms,
        model_id=MODEL_ID,
        raw=result.raw,
    )
