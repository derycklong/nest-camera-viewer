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
