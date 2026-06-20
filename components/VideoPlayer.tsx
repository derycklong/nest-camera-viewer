"use client";

import { useEffect, useRef, useState } from "react";
import type { Clip } from "@/lib/types";
import { formatTime12h } from "@/lib/timezone";

type Props = {
  clip: Clip;
  onClose: () => void;
};

function formatTitle(clip: Clip): string {
  return `${clip.date} · ${formatTime12h(clip.time)} · ${clip.camera}`;
}

function formatDuration(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) return "0:00";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function VideoPlayer({ clip, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const hideControlsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isFullscreen) {
          document.exitFullscreen?.().catch(() => {});
        } else {
          onClose();
        }
      }
      if (e.key === " " || e.key === "k") {
        e.preventDefault();
        togglePlay();
      }
      if (e.key === "m") {
        toggleMute();
      }
      if (e.key === "f") {
        toggleFullscreen();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, isFullscreen]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const scheduleHideControls = () => {
    if (hideControlsTimer.current) clearTimeout(hideControlsTimer.current);
    if (playing) {
      hideControlsTimer.current = setTimeout(() => setShowControls(false), 2500);
    }
  };

  const revealControls = () => {
    setShowControls(true);
    scheduleHideControls();
  };

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused || video.ended) {
      void video.play();
    } else {
      video.pause();
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
  };

  const toggleFullscreen = () => {
    const frame = videoRef.current?.parentElement;
    if (!frame) return;
    if (!document.fullscreenElement) {
      frame.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const seek = (value: number) => {
    const video = videoRef.current;
    if (!video || !isFinite(video.duration)) return;
    video.currentTime = value * video.duration;
  };

  const isPortrait = clip.camera === "Doorbell";
  const frameClass = isPortrait
    ? "player__frame player__frame--portrait"
    : "player__frame";
  const videoClass = isPortrait
    ? "player__video player__video--portrait"
    : "player__video";

  const progress = duration > 0 ? currentTime / duration : 0;
  const buffer = duration > 0 ? buffered / duration : 0;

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
      <div
        className={frameClass}
        onClick={() => {
          togglePlay();
          revealControls();
        }}
        onMouseMove={revealControls}
        onTouchStart={revealControls}
      >
        <video
          ref={videoRef}
          key={clip.id}
          className={videoClass}
          src={`/api/video/${clip.relPath}`}
          autoPlay
          loop
          playsInline
          muted={muted}
          preload="metadata"
          onPlay={() => {
            setPlaying(true);
            scheduleHideControls();
          }}
          onPause={() => {
            setPlaying(false);
            setShowControls(true);
          }}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            setCurrentTime(v.currentTime);
            if (v.buffered.length > 0) {
              setBuffered(v.buffered.end(v.buffered.length - 1));
            }
          }}
          onLoadedMetadata={(e) => {
            const v = e.currentTarget;
            setDuration(v.duration || 0);
          }}
          onVolumeChange={(e) => {
            setMuted(e.currentTarget.muted);
          }}
        />
        <div className={`player__overlay${showControls ? " player__overlay--show" : ""}`}>
          <button
            type="button"
            className="player__big-play"
            onClick={(e) => {
              e.stopPropagation();
              togglePlay();
            }}
            aria-label={playing ? "Pause" : "Play"}
          >
            {playing ? (
              <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            ) : (
              <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
