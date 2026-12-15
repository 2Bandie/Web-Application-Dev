# Moving Pulse off Render

Keep GitHub Pages for the frontend. The backend runs on a single Docker web service with HTTPS and WebSocket support. The steps below use Koyeb and Neon as examples. Check plan availability, sleep limits and charges before creating resources.

## Database

Use a persistent PostgreSQL database with TLS. To retain accounts and scores, export the old database while accessible and restore it into an empty target before starting Pulse. Keep the original and any backup until you verify the new deployment. A fresh database installs all eight tracks but has no player history.

## Web service

1. Connect the GitHub repository to a Koyeb web service. Choose the branch containing the Dockerfile and use `main` after merging.
2. Set the working directory to `Projects/Midterm/backend`, use the Dockerfile builder with `Dockerfile`, and keep the image's default command. Expose HTTP port 8001 at / with a TCP startup check. Run one instance because Channels uses in-memory groups.
3. Configure the following variables in the host dashboard. Store private values as secrets.

| Variable | Value |
| --- | --- |
| DATABASE_URL | Private direct PostgreSQL connection string from Neon with TLS required |
| DJANGO_SECRET_KEY | Stable random secret of at least 50 characters, generated once |
| DJANGO_DEBUG | 0 |
| DJANGO_ALLOWED_HOSTS | Exact public backend hostname without scheme or path |
| CORS_ALLOWED_ORIGINS | https://2bandie.github.io |

If the hostname is assigned after creation, update DJANGO_ALLOWED_HOSTS and redeploy. Startup runs migrations and then Daphne. Confirm the public HTTPS endpoint `/api/health/` returns HTTP 200 and `{"status":"ok"}`.

## Switch traffic

In GitHub Settings → Secrets and variables → Actions → Variables, replace PULSE_BACKEND_URL with the verified public HTTPS origin only. Never put database credentials there. Run the Pages workflow on main. Test login, the eight tracks, a two-player room and saved scores after reload. Keep the previous deployment and database until these checks pass.
