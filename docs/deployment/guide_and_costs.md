# EduX Deployment, AI Provider Configuration & Honest Free-Tier Cost Guide

## 1. Local & Self-Hosted Deployment

### Prerequisites
- Docker & Docker Compose (for PostgreSQL 16 and optional MinIO S3 storage)
- Python 3.12 + `uv`
- Node.js 22+
- Optional: Ollama (`http://127.0.0.1:11434`) for zero-API-cost local LLM inference

### Step-by-Step Startup
1. Copy `.env.example` to `.env` and set a strong `EDUX_SECRET_KEY`.
2. Start PostgreSQL 16:
   ```bash
   docker compose -f infrastructure/docker/docker-compose.yml up -d postgres
   ```
3. Run database migrations & start the FastAPI backend (`http://localhost:8000`):
   ```bash
   cd apps/api
   uv sync --python 3.12
   uv run alembic upgrade head
   uv run uvicorn app.main:app --host 0.0.0.0 --port 8000
   ```
4. Build and start the Next.js PWA (`http://localhost:3100`):
   ```bash
   npm install --legacy-peer-deps
   npm run build
   npm --workspace @edux/web run start
   ```
5. Or run the entire stack in Docker containers:
   ```bash
   docker compose -f infrastructure/docker/docker-compose.yml --profile full up --build -d
   ```

### Database Backup & Recovery
- **Automated Logical Backup**:
  ```bash
  docker exec edux_postgres pg_dump -U edux -Fc edux > backups/edux_$(date +%F).dump
  ```
- **Restore**:
  ```bash
  docker exec -i edux_postgres pg_restore -U edux -d edux --clean < backups/edux_YYYY-MM-DD.dump
  ```

---

## 2. AI & Speech Provider Configuration Guide

EduX never hardcodes a single AI vendor. Configure via environment variables:

| Variable | Options / Purpose |
|---|---|
| `AI_PRIMARY_PROVIDER` | `ollama` (local free) or `openai_compatible` (OpenAI, Groq, Together, vLLM, Gemini OpenAI endpoint) |
| `OLLAMA_BASE_URL` | Default `http://127.0.0.1:11434`. Pull a general instruction model such as `ollama pull llama3.2:3b` or `qwen2.5:7b` |
| `OPENAI_COMPAT_BASE_URL` / `OPENAI_COMPAT_API_KEY` | Optional remote LLM/Audio API endpoint and server-only secret key |
| `AI_ENABLE_CURRICULUM_FALLBACK` | `true` — Ensures verified NCERT/SCERT curriculum-grounded tutoring & lesson generation even if Ollama/remote APIs time out |
| `STT_PROVIDER` | `faster_whisper` (local), `openai_compatible` (Whisper API), or `browser_fallback` |
| `TTS_PROVIDER` | `piper` (local neural TTS binary), `openai_compatible`, or `browser_fallback` |

> **Honest Voice Quality Note**: Browser `speechSynthesis` is provided only as a zero-cost fallback so voice output functions out-of-the-box without paid credentials; its voice naturalness and Malayalam voice availability vary significantly by OS/browser. For consistent child-friendly voices across Android and desktop, configure local `piper` models or an `openai_compatible` neural TTS endpoint on the server.

---

## 3. Free-First Infrastructure Limits & Honest Cost Assessment

Do **not** treat free hosting tiers as unlimited production capacity:

| Component | Free / Open-Source Option | Actual Free-Tier Limits | Scaling / Paid Threshold |
|---|---|---|---|
| **Database** | Self-hosted PostgreSQL 16 (Docker) or Supabase Free | Supabase Free: **500 MB** DB size, shared CPU, pauses after inactivity on free plan; connection pool limits | Move to Supabase Pro (\$25/mo) or managed Postgres on a \$5–\$12/mo VPS once active students exceed ~500 |
| **Object & Video Storage** | Local disk / Self-hosted MinIO / Cloudflare R2 | Cloudflare R2 Free: **10 GB/month** storage, 1M Class A ops, 10M Class B ops, zero egress fees (requires payment card on file). Cloudflare Stream has **no free tier** (starts at \$5/1,000 mins stored) — therefore EduX uses R2/S3/Local HTTP 206 Range streaming directly | R2 beyond 10 GB costs \$0.015/GB-month |
| **Frontend Hosting** | Cloudflare Pages / Self-hosted Node container | Cloudflare Pages Free: 500 builds/month, 100k Worker requests/day on SSR adapters | Self-hosted VPS or Cloudflare Workers Paid (\$5/mo) |
| **AI Inference** | Local Ollama / OpenAI-compatible API | Local 3B–8B model requires **4–8 GB RAM** (CPU: ~8–15 tok/s; GPU recommended for >3 concurrent live voice students) | Built-in `AI_DAILY_TOKEN_BUDGET_PER_STUDENT` (default 60k tokens/day) and `AI_DAILY_COST_CAP_USD_PER_USER` (\$0.50/day) prevent runaway API bills |
