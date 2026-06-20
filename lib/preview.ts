import { promises as fs } from "node:fs";
import path from "node:path";
import ffmpegPath from "ffmpeg-static";
import ffmpeg from "fluent-ffmpeg";
import { CACHE_DIR, VIDEO_ROOT, previewPathFor } from "./videos";
import type { Clip } from "./types";

const CACHE_MAX_AGE_DAYS = 60;

if (ffmpegPath) {
  ffmpeg.setFfmpegPath(ffmpegPath);
}

export async function ensurePreview(clip: Clip): Promise<string> {
  const out = previewPathFor(clip);
  try {
    const stat = await fs.stat(out);
    if (stat.size > 0) return out;
  } catch {
    // not present
  }
  await generate(clip, out);
  return out;
}

export function generate(clip: Clip, outPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const input = path.join(VIDEO_ROOT, clip.relPath);
    ffmpeg(input)
      .outputOptions([
        "-vf",
        "fps=6,scale=160:-1:flags=lanczos,split[s0][s1];[s0]palettegen=stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=5",
        "-loop",
        "0",
        "-threads",
        "2",
      ])
      .on("end", () => resolve())
      .on("error", (err) => reject(err))
      .save(outPath);
  });
}

export async function previewExists(clip: Clip): Promise<boolean> {
  try {
    await fs.access(previewPathFor(clip));
    return true;
  } catch {
    return false;
  }
}

export async function readPreview(clip: Clip): Promise<Buffer> {
  return fs.readFile(previewPathFor(clip));
}

export async function listMissingPreviews(clips: Clip[]): Promise<Clip[]> {
  const results = await Promise.all(
    clips.map(async (c) => ({ c, exists: await previewExists(c) })),
  );
  return results.filter((r) => !r.exists).map((r) => r.c);
}

export async function getCacheSize(): Promise<number> {
  try {
    const entries = await fs.readdir(CACHE_DIR);
    let total = 0;
    for (const e of entries) {
      try {
        const s = await fs.stat(path.join(CACHE_DIR, e));
        if (s.isFile()) total += s.size;
      } catch {
        // skip
      }
    }
    return total;
  } catch {
    return 0;
  }
}

export async function purgeStalePreviews(): Promise<{ purged: number }> {
  const cutoff = Date.now() - CACHE_MAX_AGE_DAYS * 86_400_000;
  let purged = 0;
  try {
    const entries = await fs.readdir(CACHE_DIR);
    for (const e of entries) {
      if (!e.endsWith(".gif")) continue;
      const match = e.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (!match) continue;
      const [, y, m, d] = match;
      const fileDate = new Date(`${y}-${m}-${d}T00:00:00+08:00`);
      if (fileDate.getTime() < cutoff) {
        try {
          await fs.unlink(path.join(CACHE_DIR, e));
          purged++;
        } catch {
          // skip
        }
      }
    }
  } catch {
    // cache dir missing
  }
  return { purged };
}
