# EduX Security, Child Safety & DPDP Compliance Documentation

## 1. Authentication, Session Security & RBAC
- **Password Storage**: Argon2id (`argon2-cffi`) with salted memory-hard parameters.
- **Session Revocation**: Signed tokens embed `session_version`; logging out increments `users.session_version` on the database row, immediately invalidating previously issued tokens.
- **CSRF Protection**: Cookie-authenticated unsafe requests require a matching `X-CSRF-Token` header verified with constant-time `hmac.compare_digest`.
- **Strict Ownership Enforcement**:
  - Teachers cannot view, edit, duplicate, or publish another teacher's non-published lessons (`403 Forbidden`).
  - Parents cannot view activity, modify controls, or delete child profiles belonging to another parent (`403 Forbidden`).
  - Students never receive `correct_answer_json` or `teacher_instructions_json` in lesson payloads.

## 2. Safe AI Visual Action System
- AI models **never** generate executable JavaScript, HTML, CSS, or arbitrary asset URLs.
- All visual teaching commands pass through a two-stage strict allowlist validator:
  1. Backend Pydantic v2 discriminated union (`extra="forbid"`) in `services/ai_orchestrator/visual_actions.py`.
  2. Client Zod strict discriminated union (`SafeVisualActionSchema`) in `packages/schemas/src/index.ts`.
- Only the 14 permitted actions and pre-approved 2D diagram / 3D scene identifiers are accepted. Math formulas are rendered with KaTeX `trust: false`.

## 3. File Upload Hardening
- Uploads enforce strict size limits (`STORAGE_MAX_UPLOAD_MB`), MIME allowlisting, and binary magic-byte header verification (`ftyp` for MP4, EBML for WebM, PNG/JPEG/RIFF/WebVTT signatures).
- Any file containing `<script` or `<!doctype html` signatures disguised as media is rejected with `400 Bad Request`.
- Storage keys are server-generated UUIDs with path-traversal guards.

## 4. Child Privacy & Indian DPDP Act Alignment
- **Minimal Child Data Collection**: Child accounts do not collect personal child email addresses, phone numbers, home addresses, or photos.
- **Verifiable Parental Consent Workflow**: Child sign-up requires parent guardian details and explicit consent creation across 4 granular categories (`account_creation`, `ai_tutor`, `voice_microphone`, `progress_analytics`) stored in `consent_records`.
- **Ephemeral Voice Processing**: Microphone audio chunks are held solely in ephemeral memory buffers for speech-to-text transcription and wiped immediately (`audio_buffer.clear()`). No raw child voice recordings are persisted to disk or database.
- **Moderation & Healthy Boundaries**: `services/ai_orchestrator/safety.py` blocks dangerous instructions, age-inappropriate queries, PII sharing (redacting 10-digit phone numbers, 12-digit ID numbers, and emails before model invocation), and anthropomorphic/emotional-dependency prompts (*"I am an AI learning assistant, not a real person, and I never keep secrets from parents"*).
- **Right to Erasure**: Parents can permanently delete any linked child account and all cascading progress, attempt, consent, and tutor records via `DELETE /api/v1/parent/children/{student_id}`.

## 5. Production Security Checklist & Remaining Hardening Notes
- Replace `EDUX_SECRET_KEY` with a 64-byte random secret via secret manager and set `EDUX_COOKIE_SECURE=true` behind TLS/HTTPS.
- For high-scale multi-worker deployments, back `SlidingWindowRateLimiter` with Redis so rate-limit counters are shared across processes.
- Upgrade parent declaration consent to an external e-KYC / OTP / Digilocker verification adapter as Indian DPDP Rule commencement notifications take effect for your target jurisdiction.
