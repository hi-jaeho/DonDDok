"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { fetchDailyReportCalendar } from "../api";

interface ReportDateSelectorProps {
  selectedDate: string; // YYYY-MM-DD
  dayOfWeekLabel: string;
  onSelectDate: (date: string) => void;
}

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

function formatDateDot(dateStr: string, dayLabel: string): string {
  return `${dateStr.replaceAll("-", ".")} (${dayLabel})`;
}

function getMonthCells(year: number, monthIndex: number) {
  const firstDay = new Date(year, monthIndex, 1);
  const startOffset = firstDay.getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const prevMonthDays = new Date(year, monthIndex, 0).getDate();

  const cells: Array<{
    dateStr: string;
    day: number;
    inCurrentMonth: boolean;
  }> = [];

  for (let i = startOffset - 1; i >= 0; i--) {
    const day = prevMonthDays - i;
    const prevDate = new Date(year, monthIndex - 1, day);
    const y = prevDate.getFullYear();
    const m = String(prevDate.getMonth() + 1).padStart(2, "0");
    const d = String(day).padStart(2, "0");
    cells.push({ dateStr: `${y}-${m}-${d}`, day, inCurrentMonth: false });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const m = String(monthIndex + 1).padStart(2, "0");
    const d = String(day).padStart(2, "0");
    cells.push({ dateStr: `${year}-${m}-${d}`, day, inCurrentMonth: true });
  }

  const remainder = cells.length % 7;
  if (remainder !== 0) {
    const fill = 7 - remainder;
    for (let day = 1; day <= fill; day++) {
      const nextDate = new Date(year, monthIndex + 1, day);
      const y = nextDate.getFullYear();
      const m = String(nextDate.getMonth() + 1).padStart(2, "0");
      const d = String(day).padStart(2, "0");
      cells.push({ dateStr: `${y}-${m}-${d}`, day, inCurrentMonth: false });
    }
  }

  return cells;
}

export function ReportDateSelector({
  selectedDate,
  dayOfWeekLabel,
  onSelectDate,
}: ReportDateSelectorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const [viewYear, setViewYear] = useState(() => Number(selectedDate.slice(0, 4)));
  const [viewMonthIndex, setViewMonthIndex] = useState(
    () => Number(selectedDate.slice(5, 7)) - 1
  );
  const [availableDates, setAvailableDates] = useState<string[]>([]);

  const viewMonthKey = `${viewYear}-${String(viewMonthIndex + 1).padStart(2, "0")}`;

  useEffect(() => {
    let active = true;
    void fetchDailyReportCalendar(viewMonthKey).then((res) => {
      if (active) {
        setAvailableDates(res.availableDates);
      }
    });
    return () => {
      active = false;
    };
  }, [viewMonthKey]);

  useEffect(() => {
    setViewYear(Number(selectedDate.slice(0, 4)));
    setViewMonthIndex(Number(selectedDate.slice(5, 7)) - 1);
  }, [selectedDate]);

  useEffect(() => {
    if (!isOpen) return;
    function handleOutsideClick(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [isOpen]);

  const sortedDates = useMemo(
    () => [...availableDates].sort(),
    [availableDates]
  );

  const currentIdx = sortedDates.indexOf(selectedDate);
  const prevAvailable = currentIdx > 0 ? sortedDates[currentIdx - 1] : null;
  const nextAvailable =
    currentIdx >= 0 && currentIdx < sortedDates.length - 1
      ? sortedDates[currentIdx + 1]
      : null;

  const cells = useMemo(
    () => getMonthCells(viewYear, viewMonthIndex),
    [viewYear, viewMonthIndex]
  );

  const moveMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonthIndex + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonthIndex(next.getMonth());
  };

  return (
    <div ref={containerRef} className="relative">
      <div
        className={`flex items-center gap-1 bg-surface border rounded-lg p-1 transition-colors ${
          isOpen ? "border-primary ring-2 ring-primary/15" : "border-border"
        }`}
      >
        <button
          type="button"
          onClick={() => prevAvailable && onSelectDate(prevAvailable)}
          disabled={!prevAvailable}
          aria-label="이전 날짜"
          className={`p-1.5 rounded-md transition-colors ${
            prevAvailable
              ? "text-ink-secondary hover:bg-surface-subtle hover:text-ink"
              : "text-ink-muted cursor-not-allowed"
          }`}
        >
          <svg
            className="w-4 h-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-label="날짜 선택 달력 열기"
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-semibold tabular-nums transition-colors ${
            isOpen
              ? "bg-primary-tint text-primary"
              : "text-ink hover:bg-surface-subtle"
          }`}
        >
          <svg
            className="w-4 h-4 text-primary"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M16 2v4M8 2v4M3 10h18" />
          </svg>
          <span>{formatDateDot(selectedDate, dayOfWeekLabel)}</span>
        </button>

        <button
          type="button"
          onClick={() => nextAvailable && onSelectDate(nextAvailable)}
          disabled={!nextAvailable}
          aria-label="다음 날짜"
          className={`p-1.5 rounded-md transition-colors ${
            nextAvailable
              ? "text-ink-secondary hover:bg-surface-subtle hover:text-ink"
              : "text-ink-muted cursor-not-allowed"
          }`}
        >
          <svg
            className="w-4 h-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path d="M9 18l6-6-6-6" />
          </svg>
        </button>
      </div>

      {isOpen ? (
        <div
          role="dialog"
          aria-label="리포트 날짜 선택 달력"
          className="absolute right-0 top-full mt-2 z-30 w-[300px] bg-surface border border-border rounded-xl shadow-lg p-4 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-base font-bold text-ink tabular-nums">
              {viewYear}년 {viewMonthIndex + 1}월
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => moveMonth(-1)}
                aria-label="이전 달"
                className="w-8 h-8 rounded-full flex items-center justify-center text-ink-secondary bg-surface-subtle hover:bg-primary-tint hover:text-primary transition-colors"
              >
                <svg
                  className="w-4 h-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => moveMonth(1)}
                aria-label="다음 달"
                className="w-8 h-8 rounded-full flex items-center justify-center text-ink-secondary bg-surface-subtle hover:bg-primary-tint hover:text-primary transition-colors"
              >
                <svg
                  className="w-4 h-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 text-center">
            {WEEKDAYS.map((wd) => (
              <span
                key={wd}
                className="text-xs font-medium text-ink-secondary py-1"
              >
                {wd}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-y-1 text-center tabular-nums">
            {cells.map((cell) => {
              const isSelected = cell.dateStr === selectedDate;
              const isAvailable = availableDates.includes(cell.dateStr);
              const clickable = cell.inCurrentMonth && isAvailable;

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  disabled={!clickable}
                  onClick={() => {
                    if (!clickable) return;
                    onSelectDate(cell.dateStr);
                    setIsOpen(false);
                  }}
                  title={
                    isAvailable
                      ? `${cell.dateStr} 리포트 조회`
                      : "발행된 리포트 없음"
                  }
                  className={`relative h-8 w-8 mx-auto rounded-full flex items-center justify-center text-sm transition-colors ${
                    isSelected
                      ? "bg-primary text-white font-semibold"
                      : clickable
                        ? "text-ink hover:bg-primary-tint hover:text-primary font-medium"
                        : "text-ink-muted cursor-not-allowed"
                  }`}
                >
                  {cell.day}
                  {isAvailable && !isSelected && cell.inCurrentMonth ? (
                    <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-primary" />
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-border flex items-center justify-between text-xs text-ink-secondary">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-primary" />
              리포트 발행일
            </span>
            <span>평일 08:00 발행</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
