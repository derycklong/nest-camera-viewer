import type { Clip } from "./types";
import { generate } from "./preview";
import { previewPathFor } from "./videos";
import { promises as fs } from "node:fs";

type QueueState = {
  pending: Set<string>;
  totalEnqueued: number;
  totalCompleted: number;
  totalFailed: number;
  lastError: string | null;
  enqueuedAt: Map<string, number>;
  busyCount: number;
};

const MAX_CONCURRENT = 2;
const WORKER_TIMEOUT_MS = 30_000;
const state: QueueState = {
  pending: new Set(),
  totalEnqueued: 0,
  totalCompleted: 0,
  totalFailed: 0,
  lastError: null,
  enqueuedAt: new Map(),
  busyCount: 0,
};

let running = false;
const waiters: Array<() => void> = [];

function pump(): void {
  if (state.busyCount >= MAX_CONCURRENT || waiters.length === 0) {
    if (state.busyCount === 0 && waiters.length === 0) {
      running = false;
    }
    return;
  }
  while (state.busyCount < MAX_CONCURRENT && waiters.length > 0) {
    const next = waiters.shift();
    if (next) next();
  }
}

async function processOne(clip: Clip): Promise<void> {
  const out = previewPathFor(clip);
  try {
    const exists = await fs
      .access(out)
      .then(() => true)
      .catch(() => false);
    if (exists) return;

    await Promise.race([
      generate(clip, out),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("ffmpeg timeout")), WORKER_TIMEOUT_MS),
      ),
    ]);
    state.totalCompleted += 1;
  } catch (err) {
    state.totalFailed += 1;
    state.lastError = err instanceof Error ? err.message : String(err);
    console.error(`[previewQueue] failed for ${clip.id}:`, err);
    try { await fs.unlink(out); } catch { /* ignore */ }
  } finally {
    state.pending.delete(clip.id);
    state.enqueuedAt.delete(clip.id);
    state.busyCount -= 1;
    pump();
  }
}

function enqueue(clip: Clip): void {
  if (state.pending.has(clip.id)) return;
  state.pending.add(clip.id);
  state.enqueuedAt.set(clip.id, Date.now());
  state.totalEnqueued += 1;
  waiters.push(() => {
    state.busyCount += 1;
    void processOne(clip);
  });
  if (!running) {
    running = true;
  }
  pump();
}

export function enqueueClips(clips: Clip[]): void {
  for (const c of clips) enqueue(c);
}

export function getStatus(): {
  pending: number;
  busy: number;
  totalEnqueued: number;
  totalCompleted: number;
  totalFailed: number;
  lastError: string | null;
} {
  return {
    pending: state.pending.size,
    busy: state.busyCount,
    totalEnqueued: state.totalEnqueued,
    totalCompleted: state.totalCompleted,
    totalFailed: state.totalFailed,
    lastError: state.lastError,
  };
}
