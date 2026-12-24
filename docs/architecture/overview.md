# EduX System Architecture Overview

EduX is a production-oriented, child-safe interactive AI learning platform targeting students aged 8–12 across **CBSE** and **Kerala State** curricula in **English (`en`)** and **Malayalam (`ml`)**, designed to scale cleanly to additional boards, grades, and languages.

## Architectural Boundaries

1. **Web & Android-Compatible PWA (`apps/web`)**
   - Built with Next.js App Router, strict TypeScript, Tailwind CSS, Zustand, and TanStack Query.
   - Distinct UX surfaces for **Students** (calm, large-target, distraction-free learning path), **Teachers** (professional lesson/video authoring studio & analytics), and **Parents** (transparent measured activity, session limits, microphone controls, and DPDP consent/deletion controls).
   - **Lazy-Loaded Visual Layers**: React Three Fiber (`three`) and Konva 2D are dynamically imported only inside active canvas/lesson routes, keeping initial dashboard bundles lightweight and providing an automatic/toggleable 2D fallback for low-memory Android devices.

2. **Shared Domain Packages (`packages/*`)**
   - `packages/schemas`: Strict Zod schemas for all 20 scene types, 14 safe AI visual actions, 10 question types, and timeline video interactions.
   - `packages/lesson-engine`: Reusable scene navigation, idempotent completion tracking, local resilience queue, and client-side state synchronization.
   - `packages/visual-engine`: Deterministic reducer that interprets server-validated AI visual actions against an allowlisted catalog of educational 2D diagrams and 3D assets. Never uses `eval`, `new Function`, or `dangerouslySetInnerHTML` for AI outputs.

3. **Core Platform API (`apps/api`)**
   - Python 3.12 + FastAPI + SQLAlchemy 2.0 + Alembic migrations backed by PostgreSQL 16.
   - Enforces server-side authentication (HttpOnly session cookies + CSRF validation + Bearer token support for programmatic tests), strict role-based ownership checks, per-route rate limiting, error sanitization, and immutable `audit_logs` for sensitive operations.

4. **Decoupled Services (`services/*`)**
   - `services/ai_orchestrator`: Multi-provider routing (`ollama`, `openai_compatible`, and `curriculum_grounded` verified fallback), timeouts, retries, daily token/cost caps, child-safety moderation, 14-step structured lesson generation pipeline (always saved as `draft` requiring explicit teacher approval before `published`), and context-aware Socratic tutoring.
   - `services/speech`: Full-duplex WebSocket streaming protocol supporting live audio chunks, voice activity/turn detection, instant barge-in cancellation (`interrupt`), optional local `faster-whisper` / remote Whisper STT, optional `piper` / remote TTS, and explicit browser speech fallback disclosure.
   - `services/media`: Pluggable storage adapter (`local` filesystem with magic-byte MIME verification and HTTP `Range` support, or `s3` for Cloudflare R2 / MinIO).
