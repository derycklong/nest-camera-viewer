"use client";

import { useEffect, useRef } from "react";
import type { Clip } from "@/lib/types";
import { formatTime12h } from "@/lib/timezone";

type Props = {
  clip: Clip;
  onClose: () => void;
};

function formatTitle(clip: Clip): string {
  return `${clip.date} · ${formatTime12h(clip.time)} · ${clip.camera}`;
}

export function VideoPlayer({ clip, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, clip.id]);

  const isPortrait = clip.camera === "Doorbell";
  const frameClass = isPortrait
    ? "player__frame player__frame--portrait"
    : "player__frame";
  const videoClass = isPortrait
    ? "player__video player__video--portrait"
    : "player__video";

  return (
    <div className="player" role="region" aria-label="Video player">
      <div className="player__head">
        <div className="player__title">{formatTitle(clip)}</div>
        <button
          ref={closeRef}
          className="iconbtn"
          onClick={onClose}
          aria-label="Close player"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
      <div className={frameClass}>
        <video
          ref={videoRef}
          key={clip.id}
          className={videoClass}
          src={`/api/video/${clip.relPath}`}
          controls
          autoPlay
          loop
          playsInline
          preload="metadata"
        />
      </div>
    </div>
  );
}
