# Deployment guide

BloodBridge deploys as two services:

- **API** — Express on Render (or any Node host).
- **Web** — Vite static build on Vercel (or Render Static Site).

They communicate over HTTPS. `VITE_API_URL` on the web app must point at the API's public `/api` base URL.

## Before you deploy

1. Create a MongoDB Atlas cluster and obtain `MONGO_URI` — see [MongoDB Atlas setup](MONGODB-ATLAS.md).
2. Generate a production JWT secret:
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
3. Change or remove the demo admin credentials before seeding a shared environment.
4. Do not commit `.env` files. Only `.env.example` files belong in source control.

---

## Deploy the API to Render

### Option A: Root Directory = `server` (recommended)

1. Push the project to GitHub/GitLab.
2. In Render, create a new **Web Service**.
3. Connect the repository and set:
   - **Root Directory:** `server`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. Set environment variables:

   | Key | Example |
   | --- | --- |
   | `NODE_ENV` | `production` |
   | `PORT` | leave unset — Render injects it |
   | `MONGO_URI` | `mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/bloodbridge?retryWrites=true&w=majority` |
   | `USE_IN_MEMORY_DB` | `false` |
   | `JWT_SECRET` | long random hex string |
   | `JWT_EXPIRES` | `7d` |
   | `RESET_TOKEN_EXPIRES_MINUTES` | `30` |
   | `CLIENT_URL` | `https://your-app.vercel.app` |
   | `ADMIN_NAME` | `BloodBridge Administrator` |
   | `ADMIN_EMAIL` | `admin@your-domain.com` |
   | `ADMIN_PASSWORD` | strong unique password |
   | `SMTP_HOST` | `smtp.yourprovider.com` |
   | `SMTP_PORT` | `587` |
   | `SMTP_USER` | `no-reply@your-domain.com` |
   | `SMTP_PASS` | SMTP password |
   | `MAIL_FROM` | `BloodBridge <no-reply@your-domain.com>` |

5. Set **Health Check Path** to `/health`.
6. Click **Create Web Service**. Render will assign a URL such as `https://bloodbridge-api.onrender.com`.

### Option B: Root Directory = repository root

Use:

- **Build Command:** `npm --prefix server install`
- **Start Command:** `npm --prefix server run start`

The same environment variables apply.

### Verify the API

```bash
curl https://bloodbridge-api.onrender.com/health
curl https://bloodbridge-api.onrender.com/api/stats
```

If you want demo data in production, run `npm run seed` locally with `MONGO_URI` pointed at the same Atlas cluster. Avoid seeding demo accounts on a public deployment.

---

## Deploy the web app to Vercel

1. In Vercel, **Add New → Project** and import the repository.
2. Set the project root to `client` (or add `client/vercel.json` as shown below).
3. Build settings:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm install`
4. Add environment variable:

   | Key | Value |
   | --- | --- |
   | `VITE_API_URL` | `https://bloodbridge-api.onrender.com/api` |

5. Deploy. Vercel outputs a URL like `https://bloodbridge.vercel.app`.
6. Update the API service's `CLIENT_URL` to this URL and redeploy the API so CORS allows the new origin.

### SPA routing

React Router paths such as `/find-donors` and `/track/BB-2026-ACFB84` must fall back to `index.html`. The repository includes `client/vercel.json`:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

This rewrite does not affect `/api` because the API is on a separate domain.

### Preview deployments

Production CORS allows only the configured `CLIENT_URL`. Vercel preview URLs are different origins. For previews either:

- set `CLIENT_URL` to the preview URL, or
- add the preview hostname to `allowedOrigins` in `server/server.js` (not recommended with production data).

---

## Alternative: deploy both on Render

1. Create the API Web Service as described above.
2. Create a second **Static Site** from the same repository:
   - **Root Directory:** `client`
   - **Build Command:** `npm install && npm run build`
   - **Publish Directory:** `client/dist`
   - **Environment:** `VITE_API_URL=https://bloodbridge-api.onrender.com/api`
3. The repository already includes `client/public/_redirects` for SPA fallback.
4. Point the API's `CLIENT_URL` at the Render static site URL.

---

## Local production check

Before deploying, validate the production build locally:

```bash
npm run build
npm run preview
```

The preview server runs at `http://localhost:4173`. Keep the API running separately at `http://localhost:5001` and ensure `client/.env` has:

```dotenv
VITE_API_URL=http://localhost:5001/api
```

Run the API smoke test against the deployed API by overriding `API`:

```bash
API=https://bloodbridge-api.onrender.com/api bash server/test/smoke.sh
```

> The smoke test creates real users and requests. Only run it against a disposable database.

---

## Production checklist

- [ ] `MONGO_URI` points to Atlas, `USE_IN_MEMORY_DB=false`.
- [ ] `JWT_SECRET` is a fresh random value.
- [ ] `NODE_ENV=production`.
- [ ] `CLIENT_URL` exactly matches the deployed frontend origin (no trailing slash).
- [ ] `VITE_API_URL` ends with `/api` and uses HTTPS.
- [ ] SPA rewrite is configured on Vercel/Render.
- [ ] `GET /health` returns 200.
- [ ] SMTP variables are configured so password reset emails work.
- [ ] Demo admin password is changed or removed.
- [ ] Atlas network access allows the API host.
- [ ] Frontend images load from `/images/...` (served from `client/public/images`).

---

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `CORS blocked` in browser | Check `CLIENT_URL` on the API and redeploy after changing it. |
| `Network request failed` / `ERR_CONNECTION_REFUSED` | `VITE_API_URL` is wrong, or the API is asleep (Render free tier). Wake it and retry. |
| `401` after login | `JWT_SECRET` changed between API restarts; tokens must be refreshed. |
| Password reset email not arriving | SMTP variables missing. In production there is no `devResetLink`; check API logs. |
| Deep link returns 404 | SPA rewrite missing. Ensure `client/vercel.json` or `client/public/_redirects` is present. |
| Build fails on Render with missing modules | Ensure the build command installs `server` dependencies, e.g. `npm --prefix server install`. |
| Local port 5000 already in use | The project defaults to `5001`; set `PORT` explicitly if needed. |

---

## Security notes

- The API uses Helmet, CORS allow-listing, rate limits, NoSQL sanitization, JWT auth, and bcrypt hashing.
- Keep `CLIENT_URL` specific; avoid wildcard CORS in production.
- Store SMTP and JWT secrets in the host's secret/environment manager, never in the repository.
- Public donor search and public request tracking intentionally omit sensitive contact fields.
