<div align="center">

# EduX

### Interactive Video-Style AI Classroom & Bilingual Learning Platform

**CBSE & Kerala State (SCERT) · English & മലയാളം · Local On-Device Indic Tiny TTS · 2D Physics & 3D WebGL Labs · Admin CMS**

[![Next.js 15](https://img.shields.io/badge/Next.js-15_App_Router-09090B?style=flat-square&logo=next.js)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Python_3.12-0F766E?style=flat-square&logo=fastapi)](https://fastapi.tiangolo.com/)
[![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16-2563EB?style=flat-square&logo=postgresql)](https://www.postgresql.org/)
[![Indic Tiny TTS](https://img.shields.io/badge/Voice-Indic_Tiny_TTS_(Local_CPU)-10B981?style=flat-square)](https://huggingface.co/sulabhkatiyar/indic-tiny-tts-malayalam)
[![Geist](https://img.shields.io/badge/Typography-Geist_%26_Geist_Mono-18181B?style=flat-square)](https://vercel.com/font)
[![DPDP Safe](https://img.shields.io/badge/Child_Safety-DPDP_Parent_Gated-F59E0B?style=flat-square)](#-child-safety--indian-dpdp-privacy)

</div>

---

**EduX** is a production-oriented, child-safe AI learning platform built for learners aged 8–12 studying **CBSE (NCERT)** and **Kerala State (SCERT)** curricula in **English (`en`)** and **Malayalam (`ml`)**.

Instead of static worksheets or text chatbots, EduX compiles every structured lesson into an **HTML-as-video interactive classroom**: a single authoritative playback clock drives smooth, narrated visual frames with karaoke word-by-word captions, an animated expressive AI teacher, live 2D physics canvases, and interactive Three.js 3D models—where every element stays clickable HTML that branches the video dynamically when the learner makes choices or taps to zoom in.

---

## Key Capabilities

### 1. Live HTML-as-Video Interactive Classroom
- **Single-Clock Timeline Compiler** (`apps/web/src/components/cinema/composition.ts`): Turns structured scenes into time-addressable video segments (`mm:ss / mm:ss`) with scrubbable tick marks for chapters, interactive gates, and learner detours.
- **Dynamic Branching**: Pauses at interactive choices (*"Every learner, their own example"*), recompiles the timeline with personalized tables, inserts **Zooming In** spotlight detours whenever a learner taps a diagram element, and plays server-graded feedback segments on quiz answers.
- **Expressive Animated Teacher & Contextual Visuals**: Draggable corner teacher avatar with natural blinking, multi-shape lip-sync, mood reactions (`welcoming`, `explaining`, `thinking`, `amazed`, `celebrating`, `encouraging`), and inline Female/Male local voice switching.
- **Synchronized Right Rail**: Live auto-following `Transcript` (`Everything` / `Commands · N`, click any sentence to seek), `Classes` chapter list, and `Ask` live AI Tutor board.

### 2. Local On-Device Neural Voice (Indic Tiny TTS)
- Runs **100% locally on CPU** with zero cloud API quotas and full child-privacy isolation using Sulabh Katiyar's 22.5M-parameter models:
  - **Indian English**: `sulabhkatiyar/indic-tiny-tts-english`
  - **Malayalam (`മലയാളം`)**: `sulabhkatiyar/indic-tiny-tts-malayalam`
- **Natural Conversational Tuning** (`services/speech/indic_tiny.py`): 10-step flow-matching ODE synthesis in conversational style (`style="conv"`), math/science spoken normalization (`1/2` → *"one half"*, `₹12.50` → *"12 rupees and 50 paise"*, `28°C` → *"28 degrees Celsius"*), punctuation-aware breath pauses, raised-cosine micro-fades, RMS loudness normalization, and disk-backed caching.

### 3. Structured Mathematics & Science Courses
| Course | Board & Grade | Language | Highlights |
| :--- | :--- | :--- | :--- |
| **Fractions & Decimals Mastery** | CBSE Class 5 | English | 3 interactive lessons: Equivalent Bars, Adding/Subtracting Fractions, Indian Rupee Decimals |
| **Geometry, Area & 3D Solids Lab** | CBSE Class 5 | English | 2 interactive lessons: Perimeter vs Area (KaTeX), 3D Cube/Cylinder/Cone WebGL Lab |
| **Factors, Multiples & Prime Numbers** | CBSE Class 5 | English | Factor pairs, prime vs composite, step-by-step LCM & HCF |
| **Kerala SCERT Class 5 Mathematics** | Kerala SCERT G5 | മലയാളം | ഭിന്നസംഖ്യകളും തുല്യഭാഗങ്ങളും & 3D ജ്യാമിതീയ രൂപങ്ങൾ with local Malayalam TTS |
| **Grade 5 Interactive Science** | CBSE Class 5 | English | 60fps Water Cycle simulation, Temperature states of matter, 3D H₂O & terrain |
| **Kerala SCERT Class 5 Basic Science** | Kerala SCERT G5 | മലയാളം | പ്രകാശസംശ്ലേഷണം (Photosynthesis) animated leaf lab & 3D Plant Cell |

### 4. Four Dedicated Role Portals
- **Student Portal (`/student`)**: Udemy/Coursera-style course catalog with live search, structured learning paths, continue-learning resume, deterministic concept mastery, and verified milestones.
- **Admin Content Studio (`/admin`)**: Full RBAC-protected CMS to create & publish courses, build multi-scene interactive lessons with 2D/3D visual assets, add subjects/chapters/questions, manage user accounts, test local Indic Tiny TTS live, and review security audit logs.
- **Teacher Studio (`/teacher`, `/teacher/studio/[id]`, `/teacher/video/[id]`)**: 14-step AI-assisted lesson draft generator (always saved as `DRAFT` until explicitly reviewed), scene editor with version history, timestamped interactive video timeline editor, classroom invite codes, and measured analytics.
- **Parent Dashboard (`/parent`)**: DPDP-aligned child profile creation, transparent study time & accuracy evidence, instant toggles for microphone/AI tutor/daily limits, and verifiable child account erasure.

### 5. Safe Visual Action & AI Architecture
- **Zero AI Code Execution in Browser**: AI models can never output executable JS/HTML. Every visual command (`show_diagram`, `show_3d_scene`, `show_formula`, `highlight_object`, `change_parameter`, `show_hint`, etc.) is validated on the server against strict Zod/Pydantic allowlists and approved asset registries.
- **Provider-Independent AI Orchestrator** (`services/ai_orchestrator/providers.py`): Supports Google Gemini Interactions API (`gemini-helium`, `store=False`), local Ollama, OpenAI-compatible endpoints, and a deterministic curriculum-grounded pedagogy fallback with strict timeouts and fail-fast rate-limit handling.

---

## System Architecture

```mermaid
flowchart LR
    U["Browser / Android PWA\nNext.js 15 · Geist · Konva · Three.js"] -->|"REST + HttpOnly Cookie + CSRF"| API["FastAPI Modular API\n27 PostgreSQL Tables · RBAC"]
    U <-->|"Live Voice / Barge-In WS"| API
    API --> DB[("PostgreSQL 16\nSQLAlchemy + Alembic")]
    API --> ST["Storage Abstraction\nLocal FS / S3 / R2 / MinIO"]
    API --> TTS["Local Indic Tiny TTS\nIndian EN + Malayalam (24 kHz)"]
    API --> AI["AI Orchestrator\nGemini / Ollama / OpenAI / Grounded Fallback"]
```

---

## Repository Structure

```text
apps/
  api/                  # FastAPI backend, 27-table SQLAlchemy + Alembic migrations, Admin CMS, Pytest suite
  web/                  # Next.js 15 App Router PWA (Geist UI, HTML-as-Video cinema player, Konva, Three.js, KaTeX)
packages/
  schemas/              # Strict Zod schemas (20 scene types, 14 safe visual actions, 10 question types)
  lesson-engine/        # Reusable scene progression, idempotent progress, authoritative video clock
  visual-engine/        # Approved 2D diagram & 3D asset library + deterministic action reducer
services/
  ai_orchestrator/      # Provider-independent LLM router, 14-step lesson studio, child-safety guardrails
  speech/               # Local Indic Tiny TTS (EN + ML), Gemini STT/TTS, Piper/OpenAI/Web Speech fallbacks
  media/                # Local filesystem & S3/R2/MinIO storage adapter with magic-byte upload checks
infrastructure/
  docker/               # Docker Compose (PostgreSQL 16, MinIO, API, Web) & Dockerfiles
tests/
  e2e/                  # Playwright Desktop Chromium & Android Mobile (Pixel 7) workflows
docs/                   # Architecture, API reference, deployment guide, security & DPDP operations
```

---

## Quick Start

### Prerequisites
- **Node.js 20+** & **npm**
- **Python 3.12+** & **[uv](https://docs.astral.sh/uv/)**
- **Docker** (for PostgreSQL 16)

### 1. Start PostgreSQL 16
```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d postgres
```

### 2. Configure Environment Variables
Copy `.env.example` to `apps/api/.env` (never commit `.env` files with secrets):
```bash
cp .env.example apps/api/.env
```
By default, `TTS_PROVIDER=indic_tiny_tts` runs 100% locally on your PC CPU for both Indian English and Malayalam. Optionally add `GEMINI_API_KEY` (server-side only) for live Gemini tutoring, lesson generation, and English ↔ Malayalam translation.

### 3. Install Backend Dependencies, Local Indic Tiny TTS & Migrate Database
```bash
cd apps/api
uv sync --python 3.12 --extra dev
# Install CPU PyTorch + Hugging Face Hub for local Indic Tiny TTS (EN + ML):
uv pip install --index-url https://download.pytorch.org/whl/cpu --extra-index-url https://pypi.org/simple torch numpy safetensors huggingface_hub
uv run alembic upgrade head
uv run uvicorn app.main:app --host 127.0.0.1 --port 8000
```
*(In development mode, an initial admin account is bootstrapped automatically: username `admin` / password `AdminEduX123!`, configurable via `EDUX_ADMIN_BOOTSTRAP_PASSWORD`.)*

### 4. Build & Launch the Web App
```bash
# From repository root
npm install --legacy-peer-deps
npm run typecheck
npm --workspace @edux/web run build
npm --workspace @edux/web run start
```
Open **http://localhost:3100** (or run on port `3000` with `npx next start -p 3000` inside `apps/web`).

---

## Running Automated Tests

```bash
# 1. Shared engine unit tests (Vitest)
npx vitest run

# 2. Backend API, Security, RBAC, Admin CMS & Local Indic Tiny TTS tests (Pytest)
cd apps/api && uv run pytest -v

# 3. Full Desktop Chromium & Android Mobile E2E tests (Playwright)
npx playwright test
```

---

## Child Safety & Indian DPDP Privacy
- **Parent-Gated Child Accounts**: Child registration collects zero child personal email addresses and records verifiable parental consent.
- **Ephemeral Audio Only**: Raw child microphone bytes are processed strictly in memory (`store=False`) and never persisted to disk or database.
- **Granular Parental Controls**: Instant toggles for microphone access, AI tutor access, daily study limits, and full account erasure.
- **Hardened Security**: Argon2id password hashing, HttpOnly signed session cookies, double-submit CSRF protection, rate limiting, strict magic-byte upload validation, security headers, and immutable audit logs.
