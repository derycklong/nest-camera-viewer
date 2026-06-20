"use client";

import { useMemo } from "react";
import type { DayMeta } from "@/lib/types";
import {
  daysInMonthLocal as daysInMonth,
  firstWeekdayOfMonth as firstWeekday,
  todayInTz,
} from "@/lib/timezone";

type Props = {
  year: number;
  month: number;
  days: DayMeta[];
  selectedDate: string;
  onSelect: (date: string) => void;
  size?: "compact" | "regular";
};

const DOW = ["S", "M", "T", "W", "T", "F", "S"];

export function CalendarGrid({
  year,
  month,
  days,
  selectedDate,
  onSelect,
  size = "regular",
}: Props) {
  const dayMap = useMemo(() => {
    const m = new Map<string, DayMeta>();
    for (const d of days) m.set(d.date, d);
    return m;
  }, [days]);

  const total = daysInMonth(year, month);
  const first = firstWeekday(year, month);
  const cells: Array<{ key: string; day?: number; date?: string }> = [];
  for (let i = 0; i < first; i++) {
    cells.push({ key: `pad-${i}` });
  }
  for (let d = 1; d <= total; d++) {
    const date = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({ key: date, day: d, date });
  }

  const today = todayInTz();
  const compact = size === "compact";

  return (
    <div
      className={`cal cal--${size}`}
      role="grid"
      aria-label={`${MONTHS[month]} ${year}`}
    >
      {DOW.map((d, i) => (
        <div key={`${d}-${i}`} className="cal__dow">
          {d}
        </div>
      ))}
      {cells.map((c) => {
        if (c.day === undefined) {
          return <div key={c.key} className="cal__cell cal__cell--empty" />;
        }
        const meta = c.date ? dayMap.get(c.date) : undefined;
        const has = !!meta;
        const isSelected = c.date === selectedDate;
        const isToday = c.date === today;
        const cls = [
          "cal__cell",
          has ? "cal__cell--has" : "",
          isToday ? "cal__cell--today" : "",
          isSelected ? "cal__cell--selected" : "",
          compact ? "cal__cell--compact" : "",
        ]
          .filter(Boolean)
          .join(" ");
        if (!has) {
          return (
            <div
              key={c.key}
              className={cls}
              aria-label={`${c.date}, no clips`}
            >
              {c.day}
            </div>
          );
        }
        return (
          <button
            key={c.key}
            className={cls}
            onClick={() => c.date && onSelect(c.date)}
            aria-label={`${c.date}, ${meta?.total} clips`}
            aria-pressed={isSelected}
          >
            {c.day}
            {meta && meta.total > 0 ? (
              <span className="cal__count">{meta.total}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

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

export function monthLabel(year: number, month: number): string {
  return `${MONTHS[month]} ${year}`;
}

export function shiftMonth(
  year: number,
  month: number,
  delta: number,
): { year: number; month: number } {
  let m = month + delta;
  let y = year;
  if (m < 0) {
    m = 11;
    y -= 1;
  } else if (m > 11) {
    m = 0;
    y += 1;
  }
  return { year: y, month: m };
}
