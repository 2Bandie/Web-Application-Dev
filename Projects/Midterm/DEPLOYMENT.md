# Publish Pulse on GitHub Pages

Choose GitHub Actions as the Pages source. Push to main or run the Pages workflow manually. It packages the other static projects alongside Pulse and ignores PULSE_BACKEND_URL.

Open https://2bandie.github.io/Web-Application-Dev/Projects/Midterm/ online once and let the browser cache the game. Reload offline and check that all eight tracks appear. Scores stay in this browser. Clearing site data removes both scores and cached files.

## Optional online deployment

For a separate build with accounts and multiplayer, configure the backend below and set VITE_BACKEND_URL at build time. Use main for the latest migrations.

## 1. Create a PostgreSQL database on Render

1. Sign into https://dashboard.render.com/ and choose **New → PostgreSQL**.
2. Choose a name such as `pulse-db` and a region close to your players. Put the backend service in the **same region**.
3. Review the available database plans before creating it. Render may charge for persistent databases; free database plans, if offered, can expire. Do not use an expiring database for records you want to keep.
4. After creation, locate the **Internal Database URL**. It is private: enter it only in Render's environment settings, never in GitHub variables, frontend files, screenshots, or chat.

The local SQLite database does not automatically transfer. The deployed site initially has fresh accounts and records. Keep your local `db.sqlite3` as a backup; if you need its accounts/results migrated, plan that as a separate import rather than replacing the live database blindly.

## 2. Create the Django web service

In Render, choose **New → Web Service**, connect GitHub, and select `2Bandie/Web-Application-Dev`.

| Setting | Value |
| --- | --- |
| Branch | `main` |
| Root Directory | `Projects/Midterm/backend` |
| Runtime | Python |
| Build Command | `bash build.sh` |
| Start Command | `bash start.sh` |
| Health Check Path | `/api/health/` |
| Instances | **1** |

Choose a web-service plan after reviewing Render's current pricing. The supplied optional blueprint uses a free web service; free services can sleep and take time to wake up. A continuously available service gives a better live-game experience.

Set these **Render environment variables**:

| Name | Value |
| --- | --- |
| `PYTHON_VERSION` | `3.12.12` |
| `DJANGO_DEBUG` | `0` |
| `DJANGO_SECRET_KEY` | Generate a random value in Render and keep it unchanged on redeploys |
| `DATABASE_URL` | Your Render PostgreSQL **Internal Database URL** |
| `CORS_ALLOWED_ORIGINS` | `https://2bandie.github.io` |

Use a generated secret of at least 50 characters. No secret value belongs in this document. Render automatically provides `RENDER_EXTERNAL_HOSTNAME`; Django adds that hostname to its allowed hosts. Do not use `*` for allowed hosts or origins. The origin contains no repository path or trailing slash.

Click **Create Web Service** and wait for a successful deploy. Startup applies migrations and seeds the four songs, then starts Daphne on Render's `$PORT`. Copy the service's public HTTPS URL, for example `https://your-assigned-name.onrender.com` (use the URL Render actually assigns).

Open **`YOUR_RENDER_URL/api/health/`**. It should return:

```json
{"status":"ok"}
```

If it returns 503, check database availability and Render deployment logs. Do not continue to Pages until the backend is healthy.

Optional: Render Blueprints can use `Projects/Midterm/render.yaml` as the Blueprint path on this branch. It creates the web service only, generates the secret, and asks for `DATABASE_URL`; create the PostgreSQL database first. Review the blueprint and billing before applying it.

### One process is intentional

Keep one instance and the provided Daphne command. Room broadcasts currently use an in-memory Channels layer. Multiple instances/processes require adding a shared Redis channel layer first. Accounts and scores are durable in PostgreSQL across service restarts; processes and live sockets reconnect after a restart.

## Local development and deployment testing

After updating an existing local Windows setup, run `.\.venv\Scripts\python.exe -m pip install -r requirements.lock.txt` from `backend` to install the new deployment dependencies.

The default remains `bash scripts/dev.sh` (or the documented Windows terminals). Without `VITE_BACKEND_URL`, Vite forwards `/api` and `/ws` to the local backend. Local SQLite is retained when `DJANGO_DEBUG=1` and no `DATABASE_URL` is set.

To build against a specific backend, set the public frontend variables when running `npm run build`:

```powershell
# From Projects\Midterm\frontend
$env:VITE_BACKEND_URL = "https://YOUR-ACTUAL-SERVICE.onrender.com"
$env:VITE_BASE_PATH = "/Web-Application-Dev/Projects/Midterm/"
npm.cmd run build
```

Use your actual assigned URL. For normal local development afterward, remove those variables from the terminal with `Remove-Item Env:VITE_BACKEND_URL, Env:VITE_BASE_PATH -ErrorAction SilentlyContinue`. Environment settings are documented in `frontend/.env.example` and `backend/.env.example`.
