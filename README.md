# Nest Camera Viewer

A mobile-optimized web app for viewing Nest camera security footage. Built with Next.js 14, TypeScript, and ffmpeg.

## Features

- **GIF preview thumbnails** — Fast-loading animated previews (160px, 6fps) generated on-demand via ffmpeg
- **Inline video player** — Plays MP4 files with full HTTP Range support, no download required
- **Portrait video support** — Doorbell clips render at 100% height; Camera clips use 16:9
- **Day/Night mode** — Dark and light themes with system-preference detection
- **Calendar navigation** — Sidebar calendar (desktop) or bottom sheet (mobile) with clip counts per day
- **Desktop layout** — 3-column grid: calendar sidebar, video player, clip grid with card thumbnails
- **Mobile layout** — Single-column with horizontal filter chips and swipeable calendar
- **Auto-refresh** — New video detection with 60s TTL cache and background GIF generation
- **Cache management** — 60-day automatic purge of stale preview GIFs
- **Docker deployment** — Standalone image with mounted video volume and persistent cache

## Quick Start

### Docker (recommended)

```bash
docker run -d --name nest-camera \
  -p 3000:3000 \
  -v "/path/to/videos:/data:ro" \
  -v nest-camera-cache:/cache \
  derycklong/nest-camera:latest
```

### Local development

```bash
npm install
npm run dev
```

Server runs at `http://localhost:3000` (bound to `0.0.0.0`).

## Obtaining a Google Master Token

A **master token** (`aas_et/...`) is required to authenticate against the Google/Nest APIs. It is long-lived and is generated from your Google account credentials.

The methods below (gpsoauth-java, glocaltokens, Docker containers) are worth trying first, but they often fail when 2FA is enabled. The following alternative flow — adapted from [julianpitt/gpsoauth-gist](https://gist.github.com/julianpitt/94774e74d36a46f9ec10ddce13cfd423) — works with 2FA enabled.

### Token types

- **OAuth token** — `oauth2_4/...`, very short lived. Needs an OAuth sign-in for an app.
- **Master token** — `aas_et/...`, long lived. Needs Google username and password.
- **Access token** — `ya29...`, lasts ~1 hour. Generated from the master token.

### Steps

1. Create a new project directory and initialize a Python project. Using [uv](https://github.com/astral-sh/uv):
   ```bash
   uv init && uv venv && source .venv/bin/activate
   ```
2. Add the `gpsoauth` dependency:
   ```bash
   uv add gpsoauth
   ```
3. Save the following script as `get_master_token.py` and replace `{Your gmail address}` with your Google account email:

   ```python
   import json
   import gpsoauth

   email = '{Your gmail address}'  # your Google username
   android_id = '0123456789abcdef'  # leave as-is
   token = 'oauth2_4/XXXXXXXXXX'  # paste oauth_token here

   master_response = gpsoauth.exchange_token(email, token, android_id)

   print("Full response for debugging:")
   print(json.dumps(master_response))

   master_token = master_response['Token']
   print(f"\nMaster token {master_token}")
   ```
4. Open <https://accounts.google.com/EmbeddedSetup> in your browser.
5. Sign in to your Google account and complete any 2FA prompts.
6. Click **I agree** when prompted. The page may appear to hang on a loading screen — that's fine, proceed to the next step.
7. Copy the value of the `oauth_token` cookie from `accounts.google.com`. Two ways in Chrome (other browsers are similar):

   **Method 1 — Site settings (lock icon):**
   1. Click the **lock** icon in the address bar.
   2. Open the **Cookies** section.
   3. Expand the `accounts.google.com` dropdown.
   4. Locate `oauth_token` and copy the value from the **Content** field.

   **Method 2 — DevTools:**
   1. Open **Developer Tools** (F12 or `Cmd/Ctrl + Shift + I`).
   2. Go to the **Application** tab.
   3. Under **Storage → Cookies**, click `https://accounts.google.com`.
   4. Find the `oauth_token` row and copy its **Cookie Value**.
8. Paste the `oauth_token` value into the `token` variable in `get_master_token.py`.
9. Run the script:
   ```bash
   uv run get_master_token.py
   ```
   The printed `aas_et/...` string is your **master token**. Set it as the `MASTER_TOKEN` environment variable for the app.

### Troubleshooting

- Make sure you've replaced both the email and the token in the script.
- The `oauth_token` is single-use and expires quickly — use it within a few minutes of obtaining it.
- After extended use, Google may flag "suspicious activity" on the account generating the token. This is a known limitation of the approach.

## Video Structure

Videos should be organized in a `YYYY/MM/DD/` directory structure:

```
video/
  2026/06/18/
    2026-06-18_20-49-24_Camera.mp4
    2026-06-18_20-50-12_Doorbell.mp4
  2026/06/19/
    ...
```

Timestamps in filenames are +8 GMT (Asia/Singapore).

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `VIDEO_ROOT` | `./video` | Path to video directory |
| `CACHE_DIR` | `./.cache/previews` | Path to GIF cache directory |
| `PORT` | `3000` | Server port |
| `HOSTNAME` | `0.0.0.0` | Server bind address |
| `MASTER_TOKEN` | _(none)_ | Google/Nest master token (`aas_et/...`) used to authenticate API requests |

## Docker Compose

```yaml
services:
  nest-camera:
    image: derycklong/nest-camera:latest
    ports:
      - "3000:3000"
    volumes:
      - /path/to/videos:/data:ro
      - nest-camera-cache:/cache
    restart: unless-stopped

volumes:
  nest-camera-cache:
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run previews` | Bulk generate all GIF previews |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript type checking |
| `npm run test` | Run Playwright tests |

## Architecture

- **Next.js 14 App Router** with standalone output
- **ffmpeg-static** for GIF generation (bundled binary)
- **Service Worker** for client-side GIF caching (LRU, 600 entries)
- **In-process queue** for background GIF generation (2 concurrent workers, 30s timeout)
- **API Routes**: `/api/days`, `/api/clips`, `/api/video/[...path]`, `/api/preview/[...path]`, `/api/preview/status`

## License

MIT
