"""Inferensi ByT5 untuk deteksi promosi judi online.

Logika prediksi dipindahkan dari versi Streamlit (legacy/streamlit/src/model_handler.py)
dengan dua penyesuaian yang disengaja:

1. Model ditarik dari HuggingFace Hub, bukan dari folder lokal `model/<id>`.
   Ini yang membuat layanan bisa jalan di HF Spaces tanpa commit file 1.1 GB.
2. Penempatan device eksplisit (`.to(device)`) menggantikan `device_map="auto"`,
   sehingga tidak bergantung pada `accelerate`. Tidak mengubah hasil prediksi.

Perhitungan confidence dipertahankan apa adanya: softmax atas logits token pertama
yang di-generate. Ini valid karena ByT5 bekerja di tingkat byte, sehingga "judi" dan
"aman" sudah berbeda sejak byte pertama (j=0x6A vs a=0x61).
"""

from __future__ import annotations

import logging
import os
import threading
import time
from dataclasses import dataclass

import torch
import torch.nn.functional as F
from transformers import AutoModelForSeq2SeqLM, AutoTokenizer

logger = logging.getLogger(__name__)

# Batas panjang input, mengikuti aturan yang sama dengan versi Streamlit.
MAX_INPUT_BYTES = 512


class ValidationError(ValueError):
    """Input ditolak sebelum sampai ke model."""


def validate_text(text: str) -> str:
    """Validasi input dan kembalikan teks yang sudah dirapikan.

    Mengangkat ValidationError bila teks kosong atau melebihi MAX_INPUT_BYTES.
    Fungsi murni — bisa diuji tanpa memuat model.
    """
    if text is None:
        raise ValidationError("Teks tidak boleh kosong.")

    stripped = text.strip()
    if not stripped:
        raise ValidationError("Teks tidak boleh kosong.")

    byte_len = len(stripped.encode("utf-8"))
    if byte_len > MAX_INPUT_BYTES:
        raise ValidationError(
            f"Teks terlalu panjang ({byte_len} byte). Maksimal {MAX_INPUT_BYTES} byte."
        )

    return stripped


def normalize_label(decoded: str) -> str:
    """Petakan keluaran mentah model ke label kanonik.

    Mengikuti perilaku versi Streamlit: apa pun yang bukan "judi" dianggap aman.
    Sengaja bias ke arah aman — model ini memang punya FP=0, dan kesalahan
    menahan komentar sah lebih merugikan daripada meloloskan spam.
    """
    return "judi" if decoded.strip().lower().startswith("judi") else "aman"


@dataclass(frozen=True)
class Prediction:
    label: str
    confidence: float
    latency_ms: int
    raw: str


def _pilih_device() -> str:
    """Tentukan device, dengan `ML_DEVICE` sebagai penentu akhir.

    Di HF Spaces ZeroGPU, `torch.cuda.is_available()` sudah ditambal `spaces`
    menjadi True sejak awal proses, jadi deteksi otomatis mengembalikan "cuda" —
    dan di sana itu memang jawaban yang benar. Tensor yang dibuat di proses utama
    hanya emulasi, tapi `@spaces.GPU` memindahkannya ke GPU sungguhan sebelum
    dipakai (lihat `infer()` di main.py).

    Karena itu `ML_DEVICE=cpu` **tidak boleh dipasang di Space ZeroGPU**: model
    akan tetap di CPU sementara kuota GPU tetap terpotong setiap panggilan —
    membayar tanpa mendapat apa pun. Env ini tetap ada untuk memaksa CPU di
    tempat lain (mis. mesin dev bergrafis, atau Cloud Run tanpa GPU).
    """
    dipaksa = os.getenv("ML_DEVICE", "").strip()
    if dipaksa:
        if dipaksa != "cuda" and os.getenv("SPACES_ZERO_GPU"):
            logger.warning(
                "ML_DEVICE=%s dipasang di Space ZeroGPU. Model akan berjalan di "
                "CPU di dalam worker GPU: kuota tetap terpotong, kecepatannya "
                "tidak. Hapus variabel ini dari setting Space.",
                dipaksa,
            )
        return dipaksa
    return "cuda" if torch.cuda.is_available() else "cpu"


class Predictor:
    """Membungkus model + tokenizer, dengan pemuatan di latar belakang.

    Model dimuat lewat thread terpisah agar endpoint /health bisa langsung merespons
    saat HF Space baru bangun dari tidur. Frontend memakai sinyal itu untuk
    menampilkan banner "membangunkan model" alih-alih membeku.
    """

    def __init__(self, hf_repo: str, model_id: str, subfolder: str = "") -> None:
        self.hf_repo = hf_repo
        self.model_id = model_id
        # File model tidak berada di root repo HF, melainkan di dalam folder
        # bernama sama dengan model_id (mis. "Model_ByT5_v1/config.json").
        # Tanpa subfolder, from_pretrained() gagal dengan "Unrecognized model".
        self.subfolder = subfolder
        self.device = _pilih_device()

        self._model = None
        self._tokenizer = None
        self._lock = threading.Lock()
        self._load_error: str | None = None

    @property
    def is_loaded(self) -> bool:
        return self._model is not None and self._tokenizer is not None

    @property
    def load_error(self) -> str | None:
        return self._load_error

    def load(self) -> None:
        """Muat model dan tokenizer. Blocking — panggil dari thread terpisah."""
        with self._lock:
            if self.is_loaded:
                return
            started = time.perf_counter()
            source = f"{self.hf_repo}/{self.subfolder}" if self.subfolder else self.hf_repo
            logger.info("Memuat %s ke %s…", source, self.device)
            try:
                kwargs = {"subfolder": self.subfolder} if self.subfolder else {}
                tokenizer = AutoTokenizer.from_pretrained(self.hf_repo, **kwargs)
                model = AutoModelForSeq2SeqLM.from_pretrained(self.hf_repo, **kwargs)
                model.to(self.device)
                model.eval()

                self._tokenizer = tokenizer
                self._model = model
                self._load_error = None
                logger.info(
                    "Model siap dalam %.1f detik.", time.perf_counter() - started
                )
            except Exception as exc:  # noqa: BLE001 — dilaporkan lewat /health
                self._load_error = str(exc)
                logger.exception("Gagal memuat model dari %s", self.hf_repo)

    def load_in_background(self) -> threading.Thread:
        thread = threading.Thread(target=self.load, name="model-loader", daemon=True)
        thread.start()
        return thread

    def predict(self, text: str) -> Prediction:
        """Jalankan inferensi. Panggil validate_text() lebih dulu di sisi pemanggil."""
        if not self.is_loaded:
            raise RuntimeError("Model belum dimuat.")

        started = time.perf_counter()

        inputs = self._tokenizer(
            text,
            return_tensors="pt",
            max_length=MAX_INPUT_BYTES,
            truncation=True,
            padding=True,
        )
        inputs = {key: value.to(self.device) for key, value in inputs.items()}

        with torch.no_grad():
            output = self._model.generate(
                **inputs,
                output_scores=True,
                return_dict_in_generate=True,
                max_new_tokens=8,
            )

        # Confidence = probabilitas token pertama yang di-generate.
        logits = output.scores[0].squeeze()
        probabilities = F.softmax(logits, dim=0)
        first_token_id = output.sequences[0, 1].item()
        confidence = probabilities[first_token_id].item()

        raw = self._tokenizer.decode(
            output.sequences[0], skip_special_tokens=True
        ).strip().lower()

        latency_ms = int((time.perf_counter() - started) * 1000)

        return Prediction(
            label=normalize_label(raw),
            confidence=confidence,
            latency_ms=latency_ms,
            raw=raw,
        )
