# WristLoom — Render & Vercel Deployment Guide

## 1. Architecture Overview
WristLoom uses **Architecture A (Next.js Modular Monolith)** inside `wristloom-frontend/`:
- **Vercel (`https://wristloom.vercel.app`)**: Hosts the primary production Next.js 16 App Router application (UI + API Route Handlers).
- **Render (`render.yaml`)**: Hosts an additional deployment of the same `wristloom-frontend` Next.js Web Service (not an extracted standalone Express API).
- **Archived Backend (`.archive/wristloom-backend`)**: Legacy Express codebase; **not** used by the frontend and **not** deployed.
- **Database & Storage**: Managed PostgreSQL + Object Storage + Realtime on **Supabase**, accessed via **Prisma 7** (`@prisma/adapter-pg`).
- **External Services**: NextAuth v5 (Google OAuth + Credentials), Razorpay (payments + HMAC webhooks), Resend (transactional email), Google Maps / Distance Matrix.

## 2. Render Service Configuration
Defined in [`render.yaml`](./render.yaml):
- **Service Name:** `wristloom`
- **Service Type:** Web Service (`runtime: node`)
- **Repository:** `https://github.com/jashu734/wristloom.git` (`main`)
- **Root Directory:** `wristloom-frontend`
- **Build Command:** `npm ci && npx prisma generate && npm run build`
- **Start Command:** `npm start` (`next start` — binds automatically to Render's `$PORT`)
- **Health Check Path:** `/api/health/live` (liveness) and `/api/health` (DB + env readiness)

## 3. Database & Prisma Safety
- Prisma Client is generated during build (`npx prisma generate`).
- Do **not** run `prisma db push --force-reset` or destructive migrations against production.
- Use `DATABASE_URL` (pooled connection) for runtime and `DIRECT_URL` for migrations (`prisma migrate deploy`).

## 4. Authentication (NextAuth v5 + Google OAuth)
- Set `AUTH_URL` and `NEXT_PUBLIC_APP_URL` to the exact deployed Render URL (`https://<service>.onrender.com`) on Render, and keep Vercel's `AUTH_URL` pointing to `https://wristloom.vercel.app`.
- In Google Cloud Console, add **both** authorized redirect URIs:
  - `https://wristloom.vercel.app/api/auth/callback/google`
  - `https://<service>.onrender.com/api/auth/callback/google`
  - `http://localhost:3000/api/auth/callback/google` (local dev)

## 5. Razorpay Payments & Webhooks
- Payments are created and verified server-side using HMAC-SHA256 timing-safe comparison.
- Webhook endpoint: `https://<service>.onrender.com/api/payments/webhook`
- Configure `RAZORPAY_WEBHOOK_SECRET` in Render environment variables and set `ALLOW_SIMULATED_PAYMENTS=false` in production.

## 6. Maintenance & Rollback
- **Deploy updates:** Push to `main` (auto-deploys on both Vercel and Render when connected).
- **Logs:** Inspect Build & Runtime Logs in the Render Dashboard.
- **Rollback:** Use Render Dashboard → **Events / Deploys → Rollback to previous deploy**.
