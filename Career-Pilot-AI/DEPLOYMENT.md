# CareerPilot AI — Production Deployment Guide (Vercel + Render + MongoDB Atlas)

This guide covers deploying **CareerPilot AI** with:
- **Frontend:** React + Vite on **Vercel** (`frontend/`)
- **Backend:** Node.js + Express on **Render** (`backend/`)
- **Database:** **MongoDB Atlas**
- **File Storage:** **Cloudinary**
- **Auth:** JWT (`Authorization: Bearer <token>`)

---

## 1. Source Code Changes vs. Manual Platform Settings

### Included in Source Code
- `backend/src/config/cors.js` & `backend/app.js`: Strict origin allowlist (`CORS_ORIGIN` + `FRONTEND_URL`), normalized origins, optional project-scoped Vercel preview matching, `OPTIONS` preflight handling, `403` on rejected origins, `helmet` security headers, `trust proxy` for Render, and `/health` + `/api/health` readiness endpoints.
- `backend/src/routes/authRoutes.js`: Rate limiting (`20` requests / 15 min) on `/register`, `/login`, and `/password`.
- `backend/server.js` & `backend/src/config/db.js`: Startup `JWT_SECRET` check, MongoDB connection before `app.listen`, graceful `SIGTERM`/`SIGINT` shutdown.
- `frontend/src/utils/api.js`: Normalizes `VITE_API_URL` (preserving `/api`), omits `Authorization` on `/auth/login` and `/auth/register`, and guards against malformed stored tokens.
- `frontend/vercel.json`: SPA fallback rewrite (`/(.*) -> /index.html`).

### Must Be Configured Manually in Vercel & Render
Environment variables, build/root directory settings, and MongoDB Atlas network access are configured in the platform dashboards (never committed to Git).

---

## 2. MongoDB Atlas Requirements

1. Create or open your cluster in **MongoDB Atlas**.
2. **Database Access:** Create a database user with read/write permissions to your database and note the username/password (URL-encode special characters in the password).
3. **Network Access:** Allow connections from Render's outbound IPs (for Render free/starter services without static outbound IPs, add `0.0.0.0/0` in Atlas Network Access, or configure Render's static outbound IPs if on a paid plan).
4. **Connection String (`MONGO_URI`):** Copy the `mongodb+srv://...` driver URI including the database name and TLS enabled (default for `mongodb+srv://`). Do **not** disable TLS verification.

---

## 3. Render Backend Configuration

### Service Settings (Render Web Service)
- **Root Directory:** `backend`
- **Runtime:** Node (`>= 22`)
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`

### Render Environment Variables
Set these in **Render Dashboard → Service → Environment**:

| Variable | Required | Example / Value | Notes |
| --- | --- | --- | --- |
| `NODE_ENV` | Yes | `production` | Disables localhost CORS defaults |
| `MONGO_URI` | Yes | `mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/career-pilot-ai?retryWrites=true&w=majority` | MongoDB Atlas URI |
| `JWT_SECRET` | Yes | *(64-char random hex/base64 string)* | Generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `CORS_ORIGIN` | Yes | `https://careerguideai-git-main-mohd22scse1410051-3676s-projects.vercel.app,https://careerguideai.vercel.app` | Comma-separated exact frontend origins (no trailing slash, never `*`) |
| `FRONTEND_URL` | Optional | `https://yourdomain.com` | Custom production domain (merged with `CORS_ORIGIN`) |
| `CORS_ALLOW_VERCEL_PREVIEWS` | Optional | `true` | Set to `true` only if you want Vercel preview URLs for your project allowed |
| `VERCEL_PROJECT_NAME` | If previews enabled | `careerguideai` | Vercel project slug used to scope preview regex |
| `VERCEL_TEAM_SLUG` | Optional | `mohd22scse1410051-3676s-projects` | Further restricts preview URLs to your Vercel team/account slug |
| `CLOUDINARY_CLOUD_NAME` | For resume upload | `<your-cloud-name>` | From Cloudinary dashboard |
| `CLOUDINARY_API_KEY` | For resume upload | `<your-api-key>` | From Cloudinary dashboard |
| `CLOUDINARY_API_SECRET` | For resume upload | `<your-api-secret>` | Server-only secret |
| `OPENAI_API_KEY` | Optional | `<your-openai-key>` | Only if using OpenAI diagnostics/features |

> **Note:** Render injects `PORT` automatically. Do not hardcode a different port unless needed; `backend/server.js` uses `process.env.PORT || 5000`.
> **Redeployment:** Any environment variable change in Render requires saving and restarting/redeploying the service (**Manual Deploy → Deploy latest commit** or automatic restart on env save).

---

## 4. Vercel Frontend Configuration

### Project Settings (Vercel)
- **Root Directory:** `frontend`
- **Framework Preset:** `Vite`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`

### Vercel Environment Variables
Set this in **Vercel Dashboard → Project → Settings → Environment Variables** (for **Production** and **Preview**):

| Variable | Required | Value |
| --- | --- | --- |
| `VITE_API_URL` | Yes | `https://career-pilot-ai-api.onrender.com/api` |

> **Important:**
> - Never put `MONGO_URI`, `JWT_SECRET`, `CLOUDINARY_API_SECRET`, or `OPENAI_API_KEY` in Vercel `VITE_*` variables—they would be bundled into public browser JavaScript.
> - **Redeployment required:** Vite inlines `import.meta.env.VITE_API_URL` at **build time**. After adding or editing `VITE_API_URL`, you **must trigger a fresh Vercel deployment** (uncheck build cache if needed).

---

## 5. Exact Redeployment Steps

1. **Commit & push** source code changes (confirm `.env` files are excluded via `git status`).
2. **Update Render Environment Variables** (`NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `CORS_ORIGIN`, `FRONTEND_URL`, optional preview vars, Cloudinary vars), then trigger **Manual Deploy** on Render and wait until logs show `MongoDB connected and verified successfully` and `Server is running on port ...`.
3. **Verify Render Health Endpoint:** Open `https://career-pilot-ai-api.onrender.com/api/health` — expect HTTP `200` with `{"success":true,"status":"ok","database":"connected"}`.
4. **Update Vercel Environment Variable** `VITE_API_URL=https://career-pilot-ai-api.onrender.com/api`, then go to **Vercel → Deployments → Redeploy** (without build cache) so the updated `VITE_API_URL` is baked into `dist/`.

---

## 6. Production Smoke-Test Checklist

- [ ] `GET https://career-pilot-ai-api.onrender.com/api/health` returns `200` (`database: "connected"`).
- [ ] Opening `https://careerguideai-git-main-mohd22scse1410051-3676s-projects.vercel.app/login` loads cleanly and refreshing `/login` or `/register` does not 404.
- [ ] DevTools Network tab on login shows `OPTIONS` preflight returning `204` with `Access-Control-Allow-Origin` matching your exact Vercel origin.
- [ ] `POST https://career-pilot-ai-api.onrender.com/api/auth/login` with valid credentials returns `200`, `{ success: true, token, user }`, and navigates to `/dashboard`.
- [ ] Invalid login credentials return `401` and display `Invalid email or password.`.
- [ ] Protected routes (`/api/auth/profile`, `/api/dashboard/stats`, `/api/jobs`, `/api/resumes`) succeed with `Authorization: Bearer <token>`.
- [ ] Requests from an unapproved origin are rejected with `403` and no `Access-Control-Allow-Origin` header.

---

## 7. Troubleshooting Production Errors

| Symptom / Status | Likely Cause | Fix |
| --- | --- | --- |
| **CORS error / `Unable to connect to the server`** | `CORS_ORIGIN` or `FRONTEND_URL` on Render does not match exact browser origin (e.g., missing branch URL, trailing slash, or `NODE_ENV=production` mismatch). | Set exact origin(s) in `CORS_ORIGIN` on Render without trailing slashes, or enable `CORS_ALLOW_VERCEL_PREVIEWS=true` + `VERCEL_PROJECT_NAME`, then redeploy Render. |
| **401 Unauthorized** | Missing/expired/invalid JWT, or `JWT_SECRET` was rotated/changed between login and profile request. | Sign in again; verify `JWT_SECRET` is consistent across Render deploys and `Authorization: Bearer <token>` is present on protected calls. |
| **404 Not Found** | Either `VITE_API_URL` omitted `/api` (or added `/api/api`), or a Vercel SPA route was refreshed without `vercel.json`. | Set `VITE_API_URL=https://career-pilot-ai-api.onrender.com/api`, ensure `frontend/vercel.json` is deployed, and redeploy Vercel. |
| **500 Internal Server Error** | Unhandled runtime error or missing `JWT_SECRET` / Cloudinary env vars on Render. | Check Render Logs; verify `JWT_SECRET` and Cloudinary credentials are configured in Render Environment. |
| **502 Bad Gateway** | Render service crashed on startup, timed out during cold start, or failed upstream Cloudinary fetch. | Check Render Logs for startup errors (`MONGO_URI` / `JWT_SECRET`). Wait ~30–50s on free-tier cold starts and retry. |
| **503 Service Unavailable** | Backend is running without an active MongoDB Atlas connection (`/api/health` reports `database: "disconnected"`). | Check MongoDB Atlas cluster status, `MONGO_URI` credentials, and Atlas Network Access IP allowlist. |
