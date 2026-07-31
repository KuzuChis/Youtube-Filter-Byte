# Image untuk HuggingFace Spaces (SDK: docker).
FROM python:3.11-slim

# HF Spaces menjalankan container sebagai UID 1000.
RUN useradd -m -u 1000 user
ENV HOME=/home/user \
    PATH=/home/user/.local/bin:$PATH \
    HF_HOME=/home/user/.cache/huggingface \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY --chown=user:user requirements.txt ./
# `--extra-index-url` CPU dipasang di sini, bukan di requirements.txt: jalur ini
# memang tanpa GPU, sementara requirements.txt dipakai bersama Space ZeroGPU
# yang justru butuh build CUDA. Tanpa index ini, image membengkak beberapa GB
# oleh runtime CUDA yang tidak akan pernah dipakai.
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir \
       --extra-index-url https://download.pytorch.org/whl/cpu \
       -r requirements.txt

# Model diunduh saat build, bukan saat startup.
# Ini menukar image yang lebih besar (±1.1 GB) dengan cold start yang jauh lebih
# singkat — Space yang baru bangun tinggal memuat dari disk, tidak mengunduh ulang
# dari Hub. Cold start adalah risiko UX nomor satu di project ini.
ARG HF_REPO=Antonius38/model_ByT5_small_YTcomment
ARG HF_SUBFOLDER=Model_ByT5_v1
ENV HF_REPO=${HF_REPO} \
    HF_SUBFOLDER=${HF_SUBFOLDER}
RUN python -c "\
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM; \
import os; r = os.environ['HF_REPO']; s = os.environ['HF_SUBFOLDER']; \
AutoTokenizer.from_pretrained(r, subfolder=s); \
AutoModelForSeq2SeqLM.from_pretrained(r, subfolder=s); \
print('Model ter-cache ke image.')"

COPY --chown=user:user . .

RUN chown -R user:user /home/user/.cache
USER user

# HF Spaces mengharapkan port 7860.
EXPOSE 7860
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "7860"]
