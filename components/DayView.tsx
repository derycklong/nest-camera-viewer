"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import type { Clip, DayMeta } from "@/lib/types";
import { formatTime12h } from "@/lib/timezone";
import { ClipRow } from "./ClipRow";
import { VideoPlayer } from "./VideoPlayer";
import { MonthSheet } from "./MonthSheet";
import { CalendarSidebar } from "./CalendarSidebar";
import { DayHeader } from "./DayHeader";

type Props = {
  initialDate: string;
  initialClips: Clip[];
  initialDays: DayMeta[];
};

type Filter = "all" | "Camera" | "Doorbell";

function prewarmDate(d: string) {
  fetch(`/api/preview/queue?date=${encodeURIComponent(d)}`, {
    cache: "no-store",
  }).catch(() => {});
}

function warmPreviewCache(urls: string[]) {
  if (typeof navigator === "undefined") return;
  if (!navigator.serviceWorker?.controller) return;
  if (urls.length === 0) return;
  navigator.serviceWorker.controller.postMessage({
    type: "PREVIEW_WARM",
    urls,
  });
}

export function DayView({ initialDate, initialClips, initialDays }: Props) {
  const router = useRouter();
  const [date, setDate] = useState(initialDate);
  const [clips, setClips] = useState<Clip[]>(initialClips);
  const [days, setDays] = useState<DayMeta[]>(initialDays);
  const [filter, setFilter] = useState<Filter>("all");
  const [activeClip, setActiveClip] = useState<Clip | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [previewStatus, setPreviewStatus] = useState<{
    pending: number;
    busy: number;
  }>({ pending: 0, busy: 0 });
  const [loading, setLoading] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const lastSyncedInitial = useRef(`${initialDate}|${initialClips.length}`);
  const clipsRef = useRef<Clip[]>(initialClips);
  const dateRef = useRef<string>(initialDate);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 900px)");
    setIsDesktop(mq.matches);
    const onChange = () => setIsDesktop(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      const urls = clips.map((c) => `/api/preview/${c.relPath}`);
      warmPreviewCache(urls);
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, [clips]);

  const initialAutoPlayed = useRef(false);

  useEffect(() => {
    const key = `${initialDate}|${initialClips.length}`;
    if (lastSyncedInitial.current !== key) {
      lastSyncedInitial.current = key;
      setDate(initialDate);
      setClips(initialClips);
    }
    if (
      isDesktop &&
      !initialAutoPlayed.current &&
      initialClips.length > 0
    ) {
      initialAutoPlayed.current = true;
      const random =
        initialClips[Math.floor(Math.random() * initialClips.length)];
      setActiveClip(random);
    }
  }, [initialDate, initialClips, isDesktop]);

  useEffect(() => {
    clipsRef.current = clips;
  }, [clips]);

  useEffect(() => {
    dateRef.current = date;
  }, [date]);

  useEffect(() => {
    const urls = clips.map((c) => `/api/preview/${c.relPath}`);
    warmPreviewCache(urls);
  }, [clips]);

  const loadClips = useCallback(async (d: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/clips?date=${d}`, { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as Clip[];
        setClips(data);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function poll() {
      try {
        const [daysRes, statusRes] = await Promise.all([
          fetch("/api/days", { cache: "no-store" }),
          fetch("/api/preview/status", { cache: "no-store" }),
        ]);
        if (cancelled) return;
        if (daysRes.ok) {
          const data = (await daysRes.json()) as DayMeta[];
          setDays(data);
        }
        if (statusRes.ok) {
          const s = (await statusRes.json()) as {
            pending: number;
            busy: number;
          };
          setPreviewStatus({ pending: s.pending, busy: s.busy });
        }
      } catch {
        // ignore
      }
    }
    void poll();
    const id = setInterval(poll, 4000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  const navigateToDate = useCallback(
    async (newDate: string) => {
      if (newDate === date) {
        setSheetOpen(false);
        return;
      }
      setActiveClip(null);
      setSheetOpen(false);
      setDate(newDate);
      prewarmDate(newDate);
      void loadClips(newDate);
      router.push(`/day/${newDate}`);
    },
    [date, router, loadClips],
  );

  const playRandomFromDay = useCallback(
    async (newDate: string) => {
      setSheetOpen(false);

      try {
        const res = await fetch(`/api/clips?date=${newDate}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as Clip[];
        if (data.length === 0) {
          setActiveClip(null);
        } else {
          const random = data[Math.floor(Math.random() * data.length)];
          setActiveClip(random);
          setClips(data);
        }
      } catch {
        // ignore
      }

      if (newDate !== dateRef.current) {
        setDate(newDate);
        prewarmDate(newDate);
        window.history.pushState({}, "", `/day/${newDate}`);
      }
    },
    [],
  );

  const filtered = clips.filter((c) => {
    if (filter === "all") return true;
    return c.camera === filter;
  });

  const dayMeta = days.find((d) => d.date === date);
  const cameraCount = dayMeta?.camera ?? 0;
  const doorbellCount = dayMeta?.doorbell ?? 0;
  const allCount = dayMeta?.total ?? clips.length;

  const dates = days.map((d) => d.date);
  const i = dates.indexOf(date);
  const hasPrev = i >= 0 && i + 1 < dates.length;
  const hasNext = i > 0;

  return (
    <div className="page">
      <DayHeader
        date={date}
        onPrev={() => {
          if (i >= 0 && i + 1 < dates.length) navigateToDate(dates[i + 1]);
        }}
        onNext={() => {
          if (i > 0) navigateToDate(dates[i - 1]);
        }}
        hasPrev={hasPrev}
        hasNext={hasNext}
        onOpenCalendar={() => setSheetOpen(true)}
        status={
          previewStatus.pending > 0
            ? `Generating ${previewStatus.pending} preview${previewStatus.pending === 1 ? "" : "s"}…`
            : null
        }
      />

      <div className="main">
        <div className="main__sidebar">
          <CalendarSidebar
            selectedDate={date}
            days={days}
            onSelect={playRandomFromDay}
          />
        </div>

        {isDesktop ? (
          <>
            <div className="main__player">
              {activeClip ? (
                <VideoPlayer
                  clip={activeClip}
                  onClose={() => setActiveClip(null)}
                  autoplay={isDesktop}
                />
              ) : null}
            </div>
            <div className="main__content">
              {loading ? (
                <div className="center">
                  <div className="spinner" />
                </div>
              ) : filtered.length === 0 ? (
                <div className="empty">
                  <p>No clips for this filter.</p>
                </div>
              ) : (
                <div className="clip-grid">
                  {filtered.map((clip) => (
                    <button
                      key={clip.id}
                      className="clip-card"
                      onClick={() => setActiveClip(clip)}
                      aria-label={`Play ${formatTime12h(clip.time)}`}
                    >
                      <img
                        className="clip-card__thumb"
                        src={`/api/preview/${clip.relPath}`}
                        alt=""
                        loading="lazy"
                        decoding="async"
                      />
                      <div className="clip-card__info">
                        <div className="clip-card__text">
                          <div className="clip-card__time">
                            {formatTime12h(clip.time)}
                          </div>
                          <div className="clip-card__camera">
                            <span
                              className={`clip-card__dot clip-card__dot--${clip.camera.toLowerCase()}`}
                            />
                            {clip.camera}
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="main__content">
              <div className="chips" role="tablist">
                <button
                  className="chip"
                  aria-pressed={filter === "all"}
                  onClick={() => setFilter("all")}
                >
                  All · {allCount}
                </button>
                <button
                  className="chip"
                  aria-pressed={filter === "Camera"}
                  onClick={() => setFilter("Camera")}
                >
                  Camera · {cameraCount}
                </button>
                <button
                  className="chip"
                  aria-pressed={filter === "Doorbell"}
                  onClick={() => setFilter("Doorbell")}
                >
                  Doorbell · {doorbellCount}
                </button>
                {previewStatus.pending > 0 ? (
                  <span className="status-pill" aria-live="polite">
                    <span className="status-pill__dot" />
                    {previewStatus.busy}/{previewStatus.pending}
                  </span>
                ) : null}
              </div>

              {loading ? (
                <div className="center">
                  <div className="spinner" />
                </div>
              ) : filtered.length === 0 ? (
                <div className="empty">
                  <p>No clips for this filter.</p>
                </div>
              ) : (
                <div className="list">
                  {filtered.map((clip) => (
                    <ClipRow
                      key={clip.id}
                      clip={clip}
                      reducedMotion={reducedMotion}
                      isActive={activeClip?.id === clip.id}
                      onPlay={() =>
                        setActiveClip((current) =>
                          current?.id === clip.id ? null : clip,
                        )
                      }
                      onClose={() => setActiveClip(null)}
                    />
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {sheetOpen ? (
        <MonthSheet
          selectedDate={date}
          days={days}
          onSelect={navigateToDate}
          onClose={() => setSheetOpen(false)}
        />
      ) : null}
    </div>
  );
}
