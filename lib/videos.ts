import { promises as fs } from "node:fs";
import path from "node:path";
import type { Clip } from "./types";

export const VIDEO_ROOT =
  process.env.VIDEO_ROOT || path.join(process.cwd(), "video");
export const CACHE_DIR =
  process.env.CACHE_DIR || path.join(process.cwd(), ".cache", "previews");

const TTL_MS = 60_000;
let cached: { clips: Clip[]; scannedAt: number } | null = null;

const FILENAME_RE =
  /^(\d{4})-(\d{2})-(\d{2})_(\d{2})-(\d{2})-(\d{2})_(Camera|Doorbell)\.mp4$/;

function parseClip(absPath: string, rel: string): Clip | null {
  const base = path.basename(rel);
  const m = base.match(FILENAME_RE);
  if (!m) return null;
  const [, yyyy, mm, dd, hh, mi, ss, camera] = m;
  const date = `${yyyy}-${mm}-${dd}`;
  const time = `${hh}-${mi}-${ss}`;
  return {
    id: base.replace(/\.mp4$/, ""),
    date,
    time,
    camera: camera as "Camera" | "Doorbell",
    relPath: rel.split(path.sep).join("/"),
    sizeBytes: 0,
    mtimeMs: 0,
  };
}

async function walk(dir: string, base: string, out: string[]): Promise<void> {
  let entries: import("node:fs").Dirent[];
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  await Promise.all(
    entries.map(async (e) => {
      const abs = path.join(dir, e.name);
      const rel = path.join(base, e.name);
      if (e.isDirectory()) {
        await walk(abs, rel, out);
      } else if (e.isFile() && e.name.endsWith(".mp4")) {
        out.push(rel);
      }
    }),
  );
}

async function scan(): Promise<Clip[]> {
  await fs.mkdir(CACHE_DIR, { recursive: true });
  const rels: string[] = [];
  await walk(VIDEO_ROOT, "", rels);

  const parsed: Clip[] = [];
  for (const rel of rels) {
    const clip = parseClip(path.join(VIDEO_ROOT, rel), rel);
    if (clip) parsed.push(clip);
  }

  parsed.sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    if (a.time !== b.time) return a.time < b.time ? 1 : -1;
    return a.camera === "Camera" ? -1 : 1;
  });

  return parsed;
}

export async function getClips(): Promise<Clip[]> {
  const now = Date.now();
  if (cached && now - cached.scannedAt < TTL_MS) {
    return cached.clips;
  }
  const clips = await scan();
  cached = { clips, scannedAt: now };
  return clips;
}

export function invalidateScanCache(): void {
  cached = null;
}

export function previewPathFor(clip: Clip): string {
  const safe = clip.relPath.replace(/[\\/]/g, "__").replace(/\.mp4$/, ".gif");
  return path.join(CACHE_DIR, safe);
}
