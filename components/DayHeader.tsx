"use client";

import { weekdayOfDate } from "@/lib/timezone";
import { ThemeToggle } from "./ThemeToggle";

type Props = {
  date: string;
  onPrev: () => void;
  onNext: () => void;
  hasPrev: boolean;
  hasNext: boolean;
  onOpenCalendar: () => void;
  status?: string | null;
};

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function formatHeading(date: string): { weekday: string; rest: string } {
  const [y, m, d] = date.split("-").map(Number);
  const weekday = WEEKDAYS[weekdayOfDate(date)];
  const rest = `${MONTHS[m - 1]} ${d}, ${y}`;
  return { weekday, rest };
}

export function DayHeader({
  date,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
  onOpenCalendar,
  status,
}: Props) {
  const { weekday, rest } = formatHeading(date);
  return (
    <header className="header">
      <button
        className="iconbtn"
        onClick={onPrev}
        disabled={!hasPrev}
        aria-label="Previous day"
        style={!hasPrev ? { opacity: 0.35 } : undefined}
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
      <div className="header__title">
        {weekday}
        <span className="header__sub">{rest}</span>
      </div>
      <div className="header__desktop-status">
        {status ? (
          <span className="status-pill">
            <span className="status-pill__dot" />
            {status}
          </span>
        ) : null}
      </div>
      <button
        className="iconbtn"
        onClick={onNext}
        disabled={!hasNext}
        aria-label="Next day"
        style={!hasNext ? { opacity: 0.35 } : undefined}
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
      <button
        className="iconbtn header__calendar-btn"
        onClick={onOpenCalendar}
        aria-label="Open calendar"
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
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      </button>
      <ThemeToggle />
    </header>
  );
}
