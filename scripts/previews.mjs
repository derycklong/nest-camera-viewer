#!/usr/bin/env node
import { promises as fs } from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import ffmpegPath from "ffmpeg-static";

const VIDEO_ROOT = process.env.VIDEO_ROOT || path.join(process.cwd(), "video");
const CACHE_DIR = process.env.CACHE_DIR || path.join(process.cwd(), ".cache", "previews");
const MAX_CONCURRENT = Number(process.env.PREVIEW_CONCURRENCY ?? 2);
const SKIP_EXISTING = process.env.PREVIEW_FORCE !== "1";

const FILENAME_RE =
  /^(\d{4})-(\d{2})-(\d{2})_(\d{2})-(\d{2})-(\d{2})_(Camera|Doorbell)\.mp4$/;

function relToCachePath(rel) {
  return path.join(CACHE_DIR, rel.replace(/[\\/]/g, "__").replace(/\.mp4$/, ".gif"));
}

async function walk(dir, base, out) {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch (err) {
    console.error(`Cannot read ${dir}: ${err.message}`);
    return;
  }
  await Promise.all(
    entries.map(async (e) => {
      const abs = path.join(dir, e.name);
      const rel = path.join(base, e.name);
      if (e.isDirectory()) {
        await walk(abs, rel, out);
      } else if (e.isFile() && e.name.endsWith(".mp4")) {
        if (FILENAME_RE.test(e.name)) out.push(rel.split(path.sep).join("/"));
      }
    }),
  );
}

function generate(rel) {
  return new Promise((resolve, reject) => {
    const input = path.join(VIDEO_ROOT, rel);
    const output = relToCachePath(rel);
    const args = [
      "-y",
      "-i",
      input,
      "-vf",
      "fps=6,scale=160:-1:flags=lanczos,split[s0][s1];[s0]palettegen=stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=5",
      "-loop",
      "0",
      "-threads",
      "2",
      output,
    ];
    const proc = spawn(ffmpegPath, args, { stdio: ["ignore", "ignore", "ignore"] });
    proc.on("error", reject);
    proc.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited ${code} for ${rel}`));
    });
  });
}

async function exists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  if (!ffmpegPath) {
    console.error("ffmpeg-static binary not found.");
    process.exit(1);
  }
  await fs.mkdir(CACHE_DIR, { recursive: true });
  const all = [];
  await walk(VIDEO_ROOT, "", all);
  console.log(`Scanned ${all.length} MP4 files.`);

  const queue = [];
  for (const rel of all) {
    const out = relToCachePath(rel);
    if (SKIP_EXISTING && (await exists(out))) continue;
    queue.push(rel);
  }
  console.log(`Need to generate: ${queue.length} (skip existing: ${SKIP_EXISTING}).`);

  let done = 0;
  let failed = 0;
  const startedAt = Date.now();

  async function worker() {
    while (queue.length > 0) {
      const rel = queue.shift();
      if (!rel) return;
      try {
        await generate(rel);
        done += 1;
        if (done % 10 === 0 || done === 1) {
          const elapsed = (Date.now() - startedAt) / 1000;
          const rate = done / elapsed;
          const remaining = (queue.length + 0) / Math.max(rate, 0.01);
          process.stdout.write(
            `\r[${done}/${done + queue.length}] ${(rate * 60).toFixed(1)} clips/min · ETA ${(remaining / 60).toFixed(1)} min  `,
          );
        }
      } catch (err) {
        failed += 1;
        console.error(`\nFailed: ${rel} — ${err.message}`);
      }
    }
  }

  await Promise.all(
    Array.from({ length: MAX_CONCURRENT }, () => worker()),
  );
  const elapsed = (Date.now() - startedAt) / 1000;
  console.log(
    `\nDone. Generated ${done}, failed ${failed}, in ${(elapsed / 60).toFixed(1)} min.`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
