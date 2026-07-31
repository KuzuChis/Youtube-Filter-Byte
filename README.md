# Byte Filter AI

Detecting Indonesian online-gambling spam in YouTube comments with a fine-tuned
**ByT5** model — served behind a YouTube-like watch page so the moderation is
visible rather than silent.

> **Status: work in progress.** The backend and inference service are done and
> tested; the UI is being built. There is no public demo yet — this README will
> be rewritten with screenshots and a live link once it is deployed.

---

## Why byte-level

Gambling spam in Indonesian comment sections is written to defeat keyword
filters: `sl0t g4c0r`, `J*D*L`, emoji padding, character substitution. ByT5
reads raw **bytes** instead of word tokens, so disguised text has nowhere to
hide. That holds up in practice — the more disguised the text, the more
confident the model gets:

```
sl0t g4c0r m4xwin depo 10rb                    -> judi 1.0000
J*D*L online gampang menang, daftar sekarang   -> judi 0.9999
```

## A documented weakness, not a hidden one

The model reports 99.7% accuracy on its held-out test set. That number is real,
but it does not survive contact with how people actually type.

A controlled experiment ([`services/ml/experiments/kapitalisasi.py`](services/ml/experiments/kapitalisasi.py))
shows the model leans on a **shortcut**: a single capital letter at the start of
a sentence flips its decision, for any text.

```
"situs slot gacor terpercaya minimal deposit 10rb pasti wd"  -> judi 0.9938
"Situs slot gacor terpercaya minimal deposit 10rb pasti wd"  -> aman 1.0000

"video kayak gini harusnya masuk tv nasional"                -> judi 0.9797
"Video kayak gini harusnya masuk tv nasional"                -> aman 1.0000
```

The last line mentions no gambling terms at all. The model did not learn *what
gambling promotion looks like*; it learned *"sentence starts with a capital →
safe"*, because in the training data ordinary comments were written in sentence
case and spam was not.

On lowercase comments — how people really type on YouTube — the false-accusation
rate is around 33%. Both numbers are true; the input distribution differs. The
admin dashboard reports this measurement instead of hiding it.

## Architecture

```
Browser ──> Next.js @ Vercel ──> Postgres (Neon)      data
                  └──────────> FastAPI @ HF Spaces    ByT5 inference
```

The inference service is stateless and knows nothing about the database. The
browser only ever talks to Next.js, so there is no CORS surface and no database
credential reaches the client.

| Component | Stack |
|---|---|
| Web | Next.js 16, React 19, TypeScript, Tailwind v4, Drizzle ORM |
| Inference | FastAPI, PyTorch, transformers (pinned `<5`) |
| Database | Postgres — Neon in production, Docker locally |

## Running locally

```bash
docker compose up -d                  # Postgres on :5433

cd apps/web
cp .env.example .env.local            # fill in the values
npm ci && npm run db:migrate && npm run db:seed
npm run dev                           # :3000

cd ../../services/ml
pip install -r requirements.txt
uvicorn main:app --port 8000          # :8000
```

Tests:

```bash
cd apps/web    && npm test && npm run typecheck
cd services/ml && pytest              # add RUN_MODEL_TESTS=1 for real inference
```

## Repository layout

```
apps/web/          Next.js app — pages, route handlers, database schema
services/ml/       FastAPI inference service (deploys to HF Spaces as-is)
  experiments/     reproducible measurements behind the claims above
legacy/streamlit/  the original thesis application, archived unchanged
docs/              design document
```

## Origin

This started as an undergraduate thesis project built with Streamlit. That
version is preserved untouched in [`legacy/streamlit/`](legacy/streamlit/); the
thesis itself is complete and submitted. This repository is the rebuild — same
model, different goals.
