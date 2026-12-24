# EduX REST & WebSocket API Reference

Base URL (Development): `http://localhost:8000`
Interactive OpenAPI Docs (Non-Production): `http://localhost:8000/api/docs`

## Authentication & CSRF Contract
- All `/api/v1/auth/login` and `/api/v1/auth/register/*` endpoints set:
  - `edux_session`: `HttpOnly`, `SameSite=Lax` cryptographically signed session cookie (`HMAC-SHA256` with server `session_version` revocation).
  - `edux_csrf`: readable double-submit CSRF cookie. Unsafe methods (`POST`, `PUT`, `PATCH`, `DELETE`) authenticated via cookie **must** send matching `X-CSRF-Token` header.
- Programmatic clients may also authenticate via `Authorization: Bearer <access_token>`.

## Endpoints Summary

### Auth (`/api/v1/auth`)
- `POST /register/student` — Creates child profile (no child email collected) + linked parent guardian account + 4 DPDP consent records (`account_creation`, `ai_tutor`, `voice_microphone`, `progress_analytics`). Rejects if `parental_consent_accepted` is `false`.
- `POST /register/parent` — Creates adult parent account.
- `POST /register/teacher` — Creates teacher workspace account.
- `POST /login` — Authenticates by username or email.
- `POST /logout` — Increments `session_version` (immediately invalidating existing tokens) and clears cookies.
- `GET /me` — Returns current user and role profile bundle.
- `PATCH /preferences` — Updates language (`en` | `ml`), curriculum (`CBSE` | `KERALA_STATE`), grade, high-contrast, large-text, and 2D-lite 3D fallback flags.

### Parent & DPDP Privacy Controls (`/api/v1/parent`)
- `GET /children` — Lists parent's own children with measured progress & accuracy summaries.
- `POST /children` — Creates an additional parent-managed child account.
- `PATCH /children/{student_id}/controls` — Updates daily session limit, language, grade, or accessibility switches.
- `PUT /children/{student_id}/consent` — Grants or revokes `account_creation`, `ai_tutor`, `voice_microphone`, or `progress_analytics`. Immediately enforced across REST and WebSocket endpoints.
- `GET /children/{student_id}/activity` — Measured lesson progress, recent attempts, and deterministic concept mastery states.
- `DELETE /children/{student_id}` — Permanent parent-controlled deletion of child account and cascading learning/tutor records.

### Curriculum & Classrooms (`/api/v1/catalog`)
- `GET /curricula`, `GET /subjects`, `GET /chapters`, `GET /courses`, `GET /visual-assets`
- `POST /courses` (Teacher), `POST /classes` (Teacher), `GET /classes` (Teacher-scoped), `POST /classes/enrol` (Student invite code join).

### Scene-Based Lesson Engine (`/api/v1/lessons`)
- `GET /lessons` — Published lessons for students; `?mine=true` returns teacher's own drafts/published/archived lessons.
- `GET /lessons/{lesson_id}` — Full ordered scenes, questions (answer keys stripped for students!), video timeline interactions, and saved resume state.
- `POST /lessons` / `PUT /lessons/{lesson_id}` — Validates all scene visual actions against the 14-action server allowlist and creates immutable `lesson_versions` snapshots.
- `POST /lessons/{lesson_id}/duplicate` — Clones lesson as new editable draft.
- `POST /lessons/{lesson_id}/status` — Teacher review & publishing state transition (`draft` | `in_review` | `published` | `unpublished` | `archived`).
- `GET /lessons/{lesson_id}/versions` — Version history audit trail.
- `POST /lessons/{lesson_id}/progress` — Idempotent scene completion, video timestamp resume, and study duration persistence.

### Assessments & Measured Mastery (`/api/v1/assessments`)
- `POST /submit` — Server-side grading across all 10 question types (`mcq`, `multi_select`, `true_false`, `short_answer`, `numerical`, `drag_drop`, `matching`, `label_diagram`, `interactive_problem`, `spoken_answer`) + deterministic `learning_states` mastery update.
- `GET /student/dashboard` — Genuine student progress, continue-learning queue, and earned achievements.
- `POST /` — Teacher custom assessment creation.
- `GET /question-bank` — Teacher & curriculum question bank.
- `GET /teacher/analytics` — Teacher-scoped lesson completion & enrolled student concept mastery analytics.

### Media & Interactive Video (`/api/v1/media`)
- `POST /upload` — Magic-byte validated media upload (`video/mp4`, `video/webm`, `image/png`, `image/jpeg`, `image/webp`, `audio/wav`, `audio/mpeg`, `text/vtt`).
- `GET /{asset_id}/status` — Processing status & metadata.
- `GET /{asset_id}/stream` — HTTP `206 Partial Content` `Range` streaming for smooth HTML5 video scrubbing.
- `PUT /lessons/{lesson_id}/video-timeline` — Saves timestamped interactive hotspots, auto-pause MCQs, annotations, and 3D overlays.

### AI Studio & Real-Time Tutor (`/api/v1/ai`)
- `GET /capabilities` — Live probe of configured LLM (`ollama`, `openai_compatible`, `curriculum_grounded`) and speech (`faster_whisper`, `piper`, `browser_fallback`) capabilities and daily token/cost budgets.
- `POST /studio/generate-lesson` — 14-step structured AI lesson generation pipeline; always stored as `status="draft"` requiring teacher review.
- `POST /tutor/sessions`, `GET /tutor/sessions/{id}`, `POST /tutor/sessions/{id}/turn`, `POST /tutor/sessions/{id}/end`
- `WS /api/v1/ai/tutor/sessions/{session_id}/live` — Full-duplex streaming voice & visual action WebSocket supporting `user_turn`, `audio_chunk`, `audio_end`, `interrupt` / `speech_start` (instant barge-in cancellation), `set_language`, and `end_session`.
