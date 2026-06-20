"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { Clip } from "@/lib/types";
import { formatTime12h } from "@/lib/timezone";
import { VideoPlayer } from "./VideoPlayer";

type Props = {
  clip: Clip;
  reducedMotion: boolean;
  onPlay: () => void;
  isActive?: boolean;
  onClose?: () => void;
};

type ImgState = "loading" | "loaded" | "missing" | "errored";

const MAX_RETRIES = 6;
const LOAD_TIMEOUT_MS = 8000;
const RETRY_DELAYS = [500, 1000, 1500, 2000, 2000, 2000];

function formatTime(time: string): string {
  return formatTime12h(time);
}

export function ClipRow({ clip, reducedMotion, onPlay, isActive, onClose }: Props) {
  const [state, setState] = useState<ImgState>("loading");
  const [attempt, setAttempt] = useState(0);
  const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const imgRef = useRef<HTMLImageElement | null>(null);

  const clearTimers = () => {
    for (const t of timersRef.current) clearTimeout(t);
    timersRef.current.clear();
  };

  useLayoutEffect(() => {
    clearTimers();
    setAttempt(0);
    if (reducedMotion) {
      setState("missing");
      return;
    }
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setState("loaded");
    } else {
      setState("loading");
    }
    return clearTimers;
  }, [clip.relPath, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) {
      setState("missing");
      return;
    }
    if (state !== "loading") return;
    const t = setTimeout(() => {
      setState((s) => (s === "loading" ? "errored" : s));
    }, LOAD_TIMEOUT_MS);
    timersRef.current.add(t);
    return () => {
      clearTimeout(t);
      timersRef.current.delete(t);
    };
  }, [state, attempt, reducedMotion]);

  useEffect(() => {
    if (!isActive) return;
    const row = imgRef.current?.closest(".row");
    if (!row) return;
    row.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [isActive]);

  useEffect(() => {
    if (reducedMotion) {
      setState("missing");
      return;
    }
    if (state !== "errored") return;
    if (attempt >= MAX_RETRIES) return;
    const delay = RETRY_DELAYS[Math.min(attempt, RETRY_DELAYS.length - 1)];
    const t = setTimeout(() => {
      setAttempt((a) => a + 1);
      setState("loading");
    }, delay);
    timersRef.current.add(t);
    return () => {
      clearTimeout(t);
      timersRef.current.delete(t);
    };
  }, [state, attempt, reducedMotion]);

  const previewUrl = `/api/preview/${clip.relPath}`;
  const imgSrc = attempt === 0 ? previewUrl : `${previewUrl}?v=${attempt}`;
  const isVisible = state !== "missing";
  const showSkeleton = state === "loading" || state === "errored";
  const canRetry = state === "errored" && attempt < MAX_RETRIES;

  return (
    <div className={`row${isActive ? " row--active" : ""}`}>
      <button
        className="row__trigger"
        onClick={onPlay}
        aria-label={isActive ? `Close ${formatTime(clip.time)}` : `Play ${formatTime(clip.time)}`}
        aria-expanded={isActive}
      >
        <div className="thumb">
          {showSkeleton ? (
            <div className="thumb__skeleton" aria-hidden="true" />
          ) : null}
          {isVisible ? (
            <img
              ref={imgRef}
              key={`${clip.relPath}`}
              className={`thumb__img${state === "loaded" ? " thumb__img--loaded" : ""}`}
              src={imgSrc}
              alt=""
              loading="eager"
              decoding="async"
              onLoad={() => {
                clearTimers();
                flushSync(() => {
                  setState("loaded");
                });
              }}
              onError={() => {
                flushSync(() => {
                  setState("errored");
                });
              }}
            />
          ) : null}
          {canRetry ? (
            <button
              type="button"
              className="thumb__retry"
              onClick={(e) => {
                e.stopPropagation();
                setAttempt(0);
                setState("loading");
              }}
              aria-label="Retry loading preview"
            >
              ↻
            </button>
          ) : null}
        </div>
        <div className="row__meta">
          <div className="row__time">{formatTime(clip.time)}</div>
        </div>
        <span
          className={`row__badge row__badge--${clip.camera.toLowerCase()}`}
        >
          {clip.camera === "Camera" ? (
            <svg
              width="11"
              height="11"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M17 10.5V7a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h12a1 1 0 001-1v-3.5l4 4v-11l-4 4z" />
            </svg>
          ) : (
            <svg
              width="11"
              height="11"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 2a7 7 0 00-7 7c0 4 7 13 7 13s7-9 7-13a7 7 0 00-7-7zm0 9.5A2.5 2.5 0 1112 6.5a2.5 2.5 0 010 5z" />
            </svg>
          )}
          {clip.camera}
        </span>
        <span className={`row__chev${isActive ? " row__chev--up" : ""}`} aria-hidden="true">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M9 18l6-6-6-6" />
          </svg>
        </span>
      </button>
      {isActive ? (
        <div className="row__player">
          <VideoPlayer clip={clip} onClose={onClose ?? (() => {})} autoplay={false} />
        </div>
      ) : null}
    </div>
  );
}
