# Deploying EduX Web on Vercel

EduX is pre-configured with a root `vercel.json` for zero-friction monorepo deployment on Vercel.

## Quick Deploy Steps

1. Import `https://github.com/sayeesx/edux` in [Vercel](https://vercel.com/new).
2. Keep **Root Directory** at the repository root (`.`) — `vercel.json` automatically runs:
   - Install: `npm install`
   - Build: `npm --workspace @edux/web run build`
   - Output: `apps/web/.next`
3. Add these **Environment Variables** in Vercel Project Settings:
   - `NEXT_PUBLIC_API_BASE_URL` = Your deployed FastAPI backend URL (e.g. `https://api.yourdomain.com`)
   - `NEXT_PUBLIC_WS_BASE_URL` = Your deployed WebSocket backend URL (e.g. `wss://api.yourdomain.com`)
4. Click **Deploy**.

## Backend CORS Setup

On your FastAPI backend (Render, Railway, Fly.io, or VPS), add your Vercel domain to `CORS_ORIGINS` (comma-separated):

```env
CORS_ORIGINS=https://edux.vercel.app,https://your-custom-domain.com
```

## Notes
- All landing page artwork is stored locally under `apps/web/public/images/landing/` (no expiring external asset links).
- Fonts (`Geist`, `Geist Mono`, `Noto Sans Malayalam`) are self-hosted via `next/font/google`.
- `NEXT_PUBLIC_API_BASE_URL` / `NEXT_PUBLIC_WS_BASE_URL` default to `http://localhost:8000` / `ws://localhost:8000` in local development.
