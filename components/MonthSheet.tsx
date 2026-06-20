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
  onClose: () => void;
};

export function MonthSheet({
  selectedDate,
  days,
  onSelect,
  onClose,
}: Props) {
  const initial = useMemo(() => {
    const [y, m] = selectedDate.split("-").map(Number);
    return { year: y, month: m - 1 };
  }, [selectedDate]);

  const [view, setView] = useState(initial);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} aria-hidden="true" />
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Calendar"
      >
        <div className="sheet__handle" aria-hidden="true" />
        <div className="sheet__head">
          <div className="sheet__nav">
            <button
              className="iconbtn"
              onClick={() => setView((v) => shiftMonth(v.year, v.month, -1))}
              aria-label="Previous month"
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
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <div className="sheet__title">
              {monthLabel(view.year, view.month)}
            </div>
            <button
              className="iconbtn"
              onClick={() => setView((v) => shiftMonth(v.year, v.month, 1))}
              aria-label="Next month"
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
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </div>
          <button
            className="iconbtn"
            onClick={onClose}
            aria-label="Close"
            style={{ marginLeft: 8 }}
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
        <div className="sheet__body">
          <CalendarGrid
            year={view.year}
            month={view.month}
            days={days}
            selectedDate={selectedDate}
            onSelect={onSelect}
            size="regular"
          />
        </div>
      </div>
    </>
  );
}
