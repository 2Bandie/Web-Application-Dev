# Pulse — Rhythm Arena

[Play offline solo on Pages](https://2bandie.github.io/Web-Application-Dev/Projects/Midterm/). Load the page online once before disconnecting. Use D, F, J, K or tap the lanes. Each completed track can set a personal best in this browser.

For local solo play, run `npm ci` and `npm run dev` in `frontend`, then visit http://127.0.0.1:5500/?offline. Production builds default to offline solo unless VITE_BACKEND_URL is set. The bundled frontend/src/catalog.json contains the eight seeded SongSerializer records.

## Online multiplayer

A playable adaptation of Project 6 (Competitive Typeracer). Instead of typing characters, players hit **D / F / J / K** in time with a shared note chart. Django owns timing, scoring, room state, and historical results; React + strict TypeScript renders the game and competitors.

All project code lives here in `Projects/Midterm`. The pre-existing empty `Rhythm` file is untouched. The Wordle and Bunny Run projects are unchanged.

## Quick start

Prerequisites: **Python 3.12**, **Node.js 24**, and npm. SQLite is included with Python; no database service, Redis, API key, or music download is needed for local play.

From `Projects/Midterm`:

```bash
./scripts/setup.sh
./scripts/dev.sh
```

Open the Vite server on port **5500** in your local development browser. API and WebSocket requests are proxied to Django on **8001**. Stop the development script with Ctrl+C. Setup can be rerun; migrations do not erase existing accounts or scores. All eight tracks are installed by migrations.

Alternatively, use two terminals:

```bash
# Terminal 1, from Projects/Midterm/backend
.venv/bin/daphne -b 127.0.0.1 -p 8001 config.asgi:application
```

```bash
# Terminal 2, from Projects/Midterm/frontend
npm run dev -- --port 5500 --strictPort
```

### Using VS Code

Open this folder in VS Code, stop the Live Server extension if it is running, and run `./scripts/dev.sh` in the integrated terminal. Open `http://localhost:5500` in your browser. Live Server cannot compile the TypeScript/React source or proxy the Django API and WebSockets; Vite handles those features on port 5500 instead. Do not use “Go Live” for this application.

### Play solo or with friends

1. Sign in and choose a track. Cards show difficulty, BPM, length, and note count.
2. For single-player, click **Play solo**. Audio is unlocked and the selected song starts after a shared-clock countdown. No code, ready button, or manual room creation is needed. Solo sessions are private and still save your results.
3. For multiplayer, click **Create multiplayer room**, share its code, and have friends join with their own accounts. Each clicks **Ready up**, then the host clicks **Start song**. All players finish together; standings compare weighted accuracy, not completion speed.
4. Press **D / F / J / K** when matching notes reach the hit line. Hold-to-repeat does not count. A hardware keyboard is required. Use the audio button to mute/unmute.
5. Watch percentage meters and timing feedback. At the end, inspect **Your records** for history and best accuracy per player and song. Longer songs do not win simply by offering more points.
6. There is no saved-session picker. Keep the level open to use solo Pause/Resume. Multiplayer participants can rejoin using the shared code after a reload. Missed notes stay missed. **Play again** preserves solo/multiplayer mode with the currently selected track.

| Track | Difficulty | BPM | Approximate length | Notes | Sound |
| --- | --- | --- | --- | --- | --- |
| Glow | Easy | 100 | 22 seconds | 32 | Gentle synth melody |
| Daybreak | Easy | 96 | 33 seconds | 37 | Rising and falling synth phrases with rests |
| Neon Circuit | Normal | 140 | 16 seconds | 32 | Faster synth melody |
| Sidewalk | Normal | 120 | 35 seconds | 74 | House beat with short eighth-note pairs |
| Midnight Drive | Hard | 128 | 48 seconds | 120 | Four-on-the-floor kick, snare/clap, hats, bass, chords |
| Crosswind | Hard | 144 | 43 seconds | 136 | Syncopated breakbeat and mirrored runs |
| Overdrive | Expert | 176 | 58 seconds | 308 | Breakbeat drums, bass, fast alternating eighth-note streams |
| Redline | Expert | 184 | 45 seconds | 246 | Breakbeat with sustained eighth-note runs |

The four additions use rounded musical-grid timestamps instead of accumulating millisecond rounding error. Overdrive changes lane patterns between phrases and ends with a sustained stream. The new migrations preserve existing accounts, charts, and results.

### Solo playback controls

While playing solo, use **Pause**, **Resume**, **Start over**, or **Quit level** above the note lanes.

- **Pause** freezes the server clock, notes, audio, accuracy, and initial countdown if it is still running. Keep the current level open to use Resume; the saved-session picker has been removed.
- **Resume** continues immediately from the saved song position. Time spent paused does not turn notes into misses.
- **Start over** restarts the same selected level with a new countdown, empty hit history, and zero score/combo. A fresh session code isolates late packets from the previous attempt.
- **Quit level** stops playback and returns to song selection. Incomplete attempts are abandoned and do not appear in completed history or leaderboards. Completed results remain saved when replaying.

These controls are solo-only; multiplayer cannot pause another player's song. Apply the latest migration after updating your files.

A mistimed key is normal gameplay, not an application error. The server sends a typed `input_rejected` packet with a readable reason, which the client displays as **MISS** feedback near the game. Duplicate or inactive inputs are safely ignored. Validation/authentication/network failures still appear as readable errors; internal Django `ErrorDetail` representations are never displayed.

### Update an existing Windows installation

Stop the frontend and backend terminals with Ctrl+C, download the updated branch (or `git pull origin multiplayer-rhythm-arena` if using Git), then run the following **inside `Projects\Midterm\backend`** in PowerShell:

```powershell
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\daphne.exe -b 127.0.0.1 -p 8001 config.asgi:application
```

In a second terminal, **inside `Projects\Midterm\frontend`**:

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the app on port **5500**. No new Python dependencies are needed for this update. On a fresh Windows installation, run `py -3.12 -m venv .venv` and `.\.venv\Scripts\python.exe -m pip install -r requirements.lock.txt` from `backend` before migrating. Keep Live Server stopped.

The audio is synthesized in the browser, with no third-party tracks or copyright-dependent assets. Audio and gameplay work without external CDN requests.

## The 15 changes / features

See [FEATURES.md](FEATURES.md) for the numbered list, rubric mapping, implementation files, and demonstration steps. These are 15 implemented features adapting the assignment concept; they are not a fabricated sequence of Git commits. Confirm with your instructor whether a new adaptation satisfies their definition of “15 changes.”

## Architecture

```mermaid
flowchart LR
    UI[React + strict TypeScript] -->|JWT REST / room actions| API[Django REST Framework]
    UI <-->|Authenticated WebSocket / snapshots + inputs| WS[Django Channels]
    API --> Rules[Transactional session services]
    WS --> Rules
    Rules --> DB[(SQLite)]
    WS --> Groups[In-memory room groups]
```

- `backend/arena/models.py`: `Profile` → User (One-to-One); Room → host/song (Foreign Keys); Room ↔ Users (Many-to-Many through Participation); Participation → Hits (Foreign Key). Unique constraints protect membership and scored notes.
- `backend/arena/services.py`: transactional room joins, ready/start transitions, input judgement, and idempotent finalization. `select_related` / `prefetch_related` load participant and song relationships without per-row lookups.
- `backend/arena/views.py` / `serializers.py`: DRF router, serializer validation, authenticated endpoints, host-only starts, capacity checks, aggregated top-20 leaderboard, last-20 personal runs.
- `backend/arena/consumers.py`: authenticate the first socket message using a JWT access token, verify room membership, enforce token expiry, reject malformed inputs, broadcast scores, and periodically send authoritative snapshots. Tokens are never placed in socket URLs.
- `frontend/src/api.ts`: Fetch client, response schema validation, structured errors, one shared refresh-token request when access expires.
- `frontend/src/auth.tsx`: authentication Context. Tokens live in tab-scoped sessionStorage; sign-out clears them. Avoid injecting untrusted HTML; a production application should additionally enforce a Content Security Policy and evaluate an HttpOnly-cookie session design.
- `frontend/src/useSession.ts`: socket lifecycle, capped exponential reconnection delay, clock offset calibration using ping round trip, judgement feedback, and restoration of already-scored notes.
- `frontend/src/Arena.tsx`: keyboard handling, canvas note rendering, Web Audio scheduling. Animation frames use refs instead of React state updates each frame.
- `frontend/src/Standings.tsx`: percentage standings and accessible accuracy meters.
- `frontend/src/App.tsx`: page container and orchestration; gameplay, networking, auth, validation, and presentation are split into dedicated modules. All props/state/network payloads are typed; no explicit `any` types.

### Scoring and synchronization

All players receive the same server `starts_at` timestamp and chart. Notes descend with a 1.6-second look-ahead. Web Audio uses an independent 25ms look-ahead timer to schedule melody and backing drums/bass, so canvas frame rate does not control the beat. Muting or changing songs cancels scheduled voices. Browser clocks are calibrated to the server; the server uses **its own receive time** to judge each note. Clients submit only a note index and lane, never a score or trusted timestamp.

| Judgement | Server timing error | Points |
| --- | --- | --- |
| Perfect | ≤ 80 ms | 1,000 |
| Good | > 80 ms and ≤ 180 ms | 600 |
| Miss | No accepted hit in the window | 0 |

Final accuracy is weighted points divided by the entire chart maximum, including misses. Live accuracy divides earned points by judged notes (expired hit windows or notes up through the latest accepted hit); it falls as misses become final. The leaderboard groups each player’s best completed accuracy by song. Consecutive accepted chart notes build a combo; skipping a note breaks it on the next hit. Maximum combo persists. Incorrect keys do not score or consume another lane's note. Duplicate, reordered, out-of-range, and wrong-lane packets are rejected. Final scores and history persist in SQLite.

This is a classroom implementation, **not bot-proof competitive anti-cheat**. Server receive-time judgement favors lower latency; there is no client-controlled latency compensation. Use a local network for demonstrations. If all clients disconnect, a later room, leaderboard, or history read finalizes overdue sessions. Finalization is lazy, not a background scheduler.

## API and socket contract

All routes except registration and token issuance require JWT authentication.

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/api/register/` | `{username, password}` → account + profile |
| POST | `/api/token/` | Login → access + refresh |
| POST | `/api/token/refresh/` | Refresh access token |
| GET | `/api/me/` | Current user |
| GET | `/api/songs/` | Paginated chart catalog |
| GET / POST | `/api/rooms/` | List own rooms / create with `{song_id}` |
| GET | `/api/rooms/{code}/` | Member-only room state |
| POST | `/api/rooms/solo/` | `{song_id}` → private, ready, running single-player session |
| POST | `/api/rooms/{code}/join/` | Join by code (max four players) |
| POST | `/api/rooms/{code}/ready/` | `{ready: boolean}` in lobby |
| POST | `/api/rooms/{code}/start/` | Host-only synchronized start |
| POST | `/api/rooms/{code}/pause/` | Freeze a solo session |
| POST | `/api/rooms/{code}/resume/` | Resume the paused clock |
| POST | `/api/rooms/{code}/restart/` | Fresh solo attempt on the same song |
| POST | `/api/rooms/{code}/quit/` | Abandon an incomplete solo attempt |
| GET | `/api/leaderboard/` | Each player's best completed accuracy per song |
| GET | `/api/history/` | Current user's recent completed runs |

Connect to `/ws/rooms/{code}/` through the same frontend origin. Send `{"type":"auth","token":"<access token>"}` within five seconds. After authentication, send `{"type":"hit","note":0,"lane":0}` or `{"type":"ping"}`. The server sends `snapshot`, `judgement`, `input_rejected`, `pong`, and `error` packets. The Zod definitions in `frontend/src/types.ts` are the client contract. Allowed origins and membership are checked independently. Input frames are bounded to 4 KB and scored inputs are limited to 40 per second per socket; REST uses DRF throttling.

## Validation

```bash
# From Projects/Midterm/backend
.venv/bin/python manage.py check
.venv/bin/python manage.py makemigrations --check --dry-run
.venv/bin/python manage.py test arena

# From Projects/Midterm/frontend
npm run build
npm run typecheck
npm run format:check
```

The backend suite also covers pause/resume clock math, paused accuracy/completion, countdown preservation, restart isolation/rollback, quit exclusion, solo-only permissions, and readable input rejection. It covers password validation, JWT login/refresh, membership, host permissions, ready gating, room capacity, chart validation, timing/lane/type checks, duplicate prevention, combo reset, finalization, leaderboard aggregation, socket authentication, origin restrictions, and reconnect state.

For the two-player browser integration test, start both servers, then:

```bash
# From Projects/Midterm/frontend
npx playwright install chromium
npm run test:e2e
# Or use an existing system Chromium:
CHROMIUM_PATH=/usr/bin/chromium npm run test:e2e
```

The multiplayer browser test uses two isolated accounts, starts a real session, plays a note in both browsers, asserts remote score broadcasts, reloads a player, waits for completion, and checks persisted history and leaderboard entries. A second browser test selects Overdrive, starts solo without a lobby, plays a note, checks percussion source creation and mute cleanup, and checks the page has no speed-competition wording. Additional browser tests cover pause/resume, frozen canvas and accuracy, in-level paused controls, restart/quit, and delayed network inputs producing MISS feedback without an error banner. These tests create uniquely named test accounts and results in the development database. Do not point it at production data.

Optional Python formatting:

```bash
# From Projects/Midterm/backend
.venv/bin/pip install -r requirements-dev.txt
.venv/bin/black --check arena config manage.py
```

Some managed command sandboxes prevent asyncio socket setup or local servers. Run the socket/browser checks with the environment's permitted network execution capability if they time out before connecting. Do not disable assertions or treat those timeouts as passed tests.

## Configuration and deployment

`backend/.env.example` documents the environment variables. The application reads exported environment variables; it does **not** automatically load `.env`. Keep real `.env` files and keys untracked. The frontend uses relative `/api` and `/ws` routes, so it needs no client secret or environment file.

For GitHub Pages plus Render, follow [DEPLOYMENT.md](DEPLOYMENT.md). Production uses PostgreSQL via a private `DATABASE_URL`, a generated Django secret, exact frontend CORS/WebSocket origins, and the supplied Render startup script. The Pages workflow builds the frontend at its project path with a public Render URL. One Daphne process/Render instance is required by the in-memory Channels layer; use Redis before scaling out. Local development still uses SQLite. Deployment configuration alone does not mean either service is live.

For two computers on a trusted LAN, bind Vite to the LAN interface (`npm run dev -- --host 0.0.0.0 --port 5500 --strictPort`) and add that exact frontend origin to the exported `CORS_ALLOWED_ORIGINS` before starting Django. Django can remain bound to loopback because Vite proxies it. Do not expose the development server to the public Internet.

## Git workflow

Review changes and make meaningful commits as you understand and extend each feature, preserving an honest history. `FEATURES.md` supplies a demonstration checklist; commit it with the implementation rather than presenting fabricated past progress. Dependencies, database files, build output, virtual environments, and test reports are ignored; lockfiles and migrations are included.

### Visual feedback

The dashboard uses your supplied flat colors, with no page slogan or bottom footer. **Best Combo** is enlarged below the lanes. Perfect hits show a bouncing **Perfect!** burst, good hits show **Good!**, and unplayed or mistimed notes show **Miss**. Each burst fades out after 650ms; reduced-motion settings use a simple fade instead of a bounce. Glow is the renamed original easy song, with the same chart ID and historical results preserved by migration.

The login card displays the Pulse logo without a tagline. The Play tab opens song selection without an empty-stage promotional block. Dashboard panels use the concise PICK YOUR TRACK and PLAY WITH OTHERS headings. The previous marketing copy and extra live-accuracy explanation have been removed.

The rounded Nunito Variable font is bundled locally with the frontend, so it does not require a Google Fonts connection. Run `npm.cmd ci` (or `npm ci`) after updating to install the font package.

The interface uses solid blue surfaces without gradients or decorative glows. Supporting labels, stats, hints, room codes, and lane keys use the rounded Nunito family as well. The dashboard no longer fetches or displays a saved-session list; in-level solo Pause/Resume remains available.

The stylesheet was rebuilt as one consistent theme (about 640 formatted lines instead of 1,194). Unused rules and layered theme overrides are removed. Blue, yellow, green, and reddish pink are the only accent colors; there are no gradients, shadows, glow filters, or hover-brightness effects. The rounded font and quick hit/miss animation remain.

The latest user-provided stylesheet supplies the page, panel, input, and accent colors. The Feel the Beat, On the Beat, and Your Live Session labels and the extra paused-state description have been removed. Countdown numbers remain, and paused labels use the existing green accent.
