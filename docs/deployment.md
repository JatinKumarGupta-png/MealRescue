# MealRescue — Free-Tier Production Deployment Guide

Deploy MealRescue completely free using:
- **Database:** Neon PostgreSQL (Free Tier)
- **Backend API:** Render Web Service (Free Tier)
- **Frontend SPA:** Vercel (Free Tier)
- **Media Storage (Optional):** Supabase Storage (Free Tier — recommended for persistent food images & NGO docs)

---

## 1. Step 1 — Neon PostgreSQL (Database)
1. Create a free account at https://neon.tech and create a project (`mealrescue`).
2. Copy the **Pooled** or **Direct** PostgreSQL connection string (`postgresql://...?sslmode=require`).
3. Keep it handy for Render's `DATABASE_URL` variable.

---

## 2. Step 2 — Render Web Service (Backend)
MealRescue is an **npm workspaces monorepo**, so configure Render from the **repository root** (`.`):

- **Service Type:** Web Service
- **Branch:** `main`
- **Root Directory:** *(leave blank / `.`)*
- **Runtime:** `Node`
- **Build Command:**
  ```bash
  npm install && npm run prisma:generate
  ```
- **Start Command:**
  ```bash
  npm run start:prod --workspace=apps/backend
  ```
  *(Runs `npx prisma migrate deploy && node src/server.js` automatically on startup.)*
- **Health Check Path:** `/api/v1/health`

### Required Render Environment Variables
Generate two unique 64-character hex secrets locally (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`):

| Variable | Value |
| :--- | :--- |
| `NODE_ENV` | `production` |
| `PORT` | `5000` (or Render's injected `PORT`) |
| `DATABASE_URL` | `postgresql://user:pass@ep-xxx.neon.tech/neondb?sslmode=require` |
| `CLIENT_URL` | `https://your-app.vercel.app` *(comma-separated URLs supported; trailing slashes stripped automatically)* |
| `JWT_ACCESS_SECRET` | `<generated_64_hex_secret>` |
| `JWT_REFRESH_SECRET` | `<generated_64_hex_secret>` |
| `STORAGE_PROVIDER` | `local` *(or `supabase` when Supabase Storage is configured below)* |
| `SUPABASE_URL` | `https://your-project.supabase.co` *(required if `STORAGE_PROVIDER=supabase`)* |
| `SUPABASE_SERVICE_ROLE_KEY` | `<your-supabase-service-role-key>` *(required if `STORAGE_PROVIDER=supabase`)* |
| `SUPABASE_BUCKET` | `food-images` |
| `NOMINATIM_USER_AGENT` | `MealRescue/1.0 (ops@your-domain.com)` |

### One-Time Demo Seed (Optional)
Once your Render backend deploys and migrations finish, run a one-time seed from your local machine (or Render Shell) pointing `DATABASE_URL` to Neon:
```bash
cd apps/backend
npm run prisma:seed
```
*(To use a custom password for seeded demo users, set `SEED_DEMO_PASSWORD` before running `npm run prisma:seed`.)*

---

## 3. Step 3 — Vercel (Frontend SPA)
Import the same GitHub repository into https://vercel.com:

- **Framework Preset:** `Vite`
- **Root Directory:** `apps/frontend`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **SPA Routing:** Configured via `apps/frontend/vercel.json` (`/(.*) -> /index.html`), so direct page refreshes on `/listings`, `/donor`, `/ngo`, etc. work without 404 errors.

### Required Vercel Environment Variables

| Variable | Value |
| :--- | :--- |
| `VITE_API_BASE_URL` | `https://your-render-backend.onrender.com/api/v1` |

> **Important Cross-Origin Cookie Note:** Because Vercel (`*.vercel.app`) and Render (`*.onrender.com`) are different domains, `NODE_ENV=production` automatically configures Express with `app.set('trust proxy', 1)` and auth cookies with `httpOnly: true`, `secure: true`, and `sameSite: 'none'`. Make sure `CLIENT_URL` on Render matches your exact Vercel HTTPS URL (without path).

---

## 4. Step 4 — Optional Supabase Storage (Persistent Media)
Render Free Tier has an ephemeral disk, so uploaded files under `local` storage reset on redeploy. For persistent uploads:
1. Create a free Supabase project -> Storage -> create a public bucket named `food-images`.
2. Set `STORAGE_PROVIDER=supabase`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_BUCKET=food-images` on Render.

---

## 5. Docker Production Builds (Self-Hosted Alternative)
```bash
docker build -f apps/backend/Dockerfile -t mealrescue-backend .
docker build -f apps/frontend/Dockerfile -t mealrescue-frontend .
```
