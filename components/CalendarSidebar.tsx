"use client";

import { useEffect, useMemo, useState } from "react";
import type { DayMeta } from "@/lib/types";
import {
  CalendarGrid,
  monthLabel,
  shiftMonth,
} from "./CalendarGrid";

type Props = {
  selectedDate: string;
  days: DayMeta[];
  onSelect: (date: string) => void;
};

export function CalendarSidebar({ selectedDate, days, onSelect }: Props) {
  const initial = useMemo(() => {
    const [y, m] = selectedDate.split("-").map(Number);
    return { year: y, month: m - 1 };
  }, [selectedDate]);

  const [view, setView] = useState(initial);

  useEffect(() => {
    setView((v) => {
      const [y, m] = selectedDate.split("-").map(Number);
      const newMonth = m - 1;
      if (y === v.year && newMonth === v.month) return v;
      return { year: y, month: newMonth };
    });
  }, [selectedDate]);

  const summary = useMemo(() => {
    const ymPrefix = `${view.year}-${String(view.month + 1).padStart(2, "0")}-`;
    let total = 0;
    let camera = 0;
    let doorbell = 0;
    for (const d of days) {
      if (!d.date.startsWith(ymPrefix)) continue;
      total += d.total;
      camera += d.camera;
      doorbell += d.doorbell;
    }
    return { total, camera, doorbell };
  }, [days, view]);

  return (
    <aside className="calendar-sidebar" aria-label="Calendar">
      <div className="calendar-sidebar__nav">
        <button
          type="button"
          className="iconbtn"
          onClick={() => setView((v) => shiftMonth(v.year, v.month, -1))}
          aria-label="Previous month"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <div className="calendar-sidebar__title">
          {monthLabel(view.year, view.month)}
        </div>
        <button
          type="button"
          className="iconbtn"
          onClick={() => setView((v) => shiftMonth(v.year, v.month, 1))}
          aria-label="Next month"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M9 18l6-6-6-6" />
          </svg>
        </button>
      </div>
      <div className="calendar-sidebar__grid">
        <CalendarGrid
          year={view.year}
          month={view.month}
          days={days}
          selectedDate={selectedDate}
          onSelect={onSelect}
          size="compact"
        />
      </div>
      <div className="calendar-sidebar__summary">
        {summary.total === 0 ? (
          <span>No clips this month</span>
        ) : (
          <>
            <div>
              <strong>{summary.total}</strong>{" "}
              {summary.total === 1 ? "clip" : "clips"}
            </div>
            <div className="calendar-sidebar__breakdown">
              <span className="calendar-sidebar__dot calendar-sidebar__dot--camera" />
              <strong>{summary.camera}</strong> Camera
              <span className="calendar-sidebar__sep">·</span>
              <span className="calendar-sidebar__dot calendar-sidebar__dot--doorbell" />
              <strong>{summary.doorbell}</strong> Doorbell
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
