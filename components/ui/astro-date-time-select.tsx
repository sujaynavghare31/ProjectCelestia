"use client";

import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";

export interface AstroDateParts {
  day: string;
  month: string;
  year: string;
}

export interface AstroTimeParts {
  hour: string;
  minute: string;
  second: string;
  period: "AM" | "PM";
}

type DatePart = keyof AstroDateParts;
type TimePart = "hour" | "minute" | "second";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MINUTES_AND_SECONDS = Array.from({ length: 60 }, (_, index) => String(index).padStart(2, "0"));

function daysInMonth(month: number, year?: number) {
  if (month === 2) {
    if (year === undefined) return 29;
    return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

export function parseDateParts(value: string): AstroDateParts {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return { day: "", month: "", year: "" };

  const [, year, month, day] = match;
  const numericYear = Number(year);
  const numericMonth = Number(month);
  const numericDay = Number(day);
  if (numericMonth < 1 || numericMonth > 12 || numericDay < 1 || numericDay > daysInMonth(numericMonth, numericYear)) {
    return { day: "", month: "", year: "" };
  }

  return { day, month, year };
}

export function updateDateParts(parts: AstroDateParts, part: DatePart, value: string): AstroDateParts {
  const next = { ...parts, [part]: value };
  if (next.day && next.month) {
    const limit = daysInMonth(Number(next.month), next.year ? Number(next.year) : undefined);
    if (Number(next.day) > limit) next.day = String(limit).padStart(2, "0");
  }
  return next;
}

export function serializeDateParts(parts: AstroDateParts): string {
  if (!parts.day || !parts.month || !parts.year) return "";
  const year = Number(parts.year);
  const month = Number(parts.month);
  const day = Number(parts.day);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(month, year)) return "";
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function parseTimeParts(value: string): AstroTimeParts {
  const match = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value);
  if (!match) return { hour: "", minute: "", second: "00", period: "AM" };

  const [, hour, minute, seconds = "00"] = match;
  const hour24 = Number(hour);
  if (hour24 > 23 || Number(minute) > 59 || Number(seconds) > 59) {
    return { hour: "", minute: "", second: "00", period: "AM" };
  }

  return {
    hour: String(hour24 % 12 || 12).padStart(2, "0"),
    minute,
    second: seconds,
    period: hour24 < 12 ? "AM" : "PM",
  };
}

export function serializeTimeParts(parts: AstroTimeParts, showSeconds = true): string {
  if (!parts.hour || !parts.minute || (showSeconds && !parts.second)) return "";
  const hour12 = Number(parts.hour);
  const minute = Number(parts.minute);
  const second = parts.second ? Number(parts.second) : 0;
  if (hour12 < 1 || hour12 > 12 || minute < 0 || minute > 59 || second < 0 || second > 59) return "";

  const hour24 = (hour12 % 12) + (parts.period === "PM" ? 12 : 0);
  return `${String(hour24).padStart(2, "0")}:${String(minute).padStart(2, "0")}:${String(second).padStart(2, "0")}`;
}

export function toggleTimePeriod(value: string): string {
  const parts = parseTimeParts(value);
  if (!parts.hour || !parts.minute) return value;
  const next = { ...parts, period: parts.period === "AM" ? "PM" as const : "AM" as const };
  return serializeTimeParts(next) || value;
}

function selectClassName() {
  return "relative z-10 h-full w-full min-w-0 appearance-none bg-transparent py-0 pl-1 pr-5 text-center text-xs tabular-nums text-stone-800 outline-none transition-colors hover:bg-stone-50/80 focus-visible:bg-stone-50/80 disabled:cursor-not-allowed disabled:opacity-50 dark:text-stone-100 dark:hover:bg-stone-800/70 dark:focus-visible:bg-stone-800/70";
}

const PILL_CLASS = "inline-flex h-10 box-border w-fit max-w-full min-w-0 items-center divide-x divide-stone-200/80 overflow-hidden rounded-xl border border-stone-200 bg-white text-stone-900 focus-within:border-[#C05A3A] focus-within:ring-2 focus-within:ring-[#C05A3A]/30 dark:divide-stone-700/80 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100";
export function AstroDateSelect({
  value,
  onChange,
  minYear = 1900,
  maxYear = 2100,
  id,
  disabled = false,
  className = "",
  name,
  required = false,
}: {
  value: string;
  onChange: (nextDate: string) => void;
  minYear?: number;
  maxYear?: number;
  id?: string;
  disabled?: boolean;
  className?: string;
  name?: string;
  required?: boolean;
}) {
  const [parts, setParts] = useState(() => parseDateParts(value));

  useEffect(() => {
    setParts(parseDateParts(value));
  }, [value]);

  const yearStart = Math.min(minYear, maxYear);
  const yearEnd = Math.max(minYear, maxYear);
  const years = Array.from({ length: yearEnd - yearStart + 1 }, (_, index) => String(yearStart + index));
  if (parts.year && !years.includes(parts.year)) years.push(parts.year);
  years.sort((left, right) => Number(left) - Number(right));

  const maxDay = parts.month
    ? daysInMonth(Number(parts.month), parts.year ? Number(parts.year) : undefined)
    : 31;

  const changePart = (part: DatePart, nextValue: string) => {
    const next = updateDateParts(parts, part, nextValue);
    setParts(next);
    const nextDate = serializeDateParts(next);
    if (nextDate) onChange(nextDate);
  };

  return (
    <div id={id} role="group" aria-label="Date" className={`${PILL_CLASS} ${className}`}>
      {name && <input type="hidden" name={name} value={serializeDateParts(parts)} />}
      <span className="relative h-full w-[3.5rem] shrink-0">
        <select
          id={id ? `${id}-day` : undefined}
          aria-label="Day"
          value={parts.day}
          required={required}
          disabled={disabled}
          onChange={(event) => changePart("day", event.target.value)}
          className={selectClassName()}
        >
          <option value="" disabled>Day</option>
          {Array.from({ length: maxDay }, (_, index) => String(index + 1).padStart(2, "0")).map((day) => (
            <option key={day} value={day}>{day}</option>
          ))}
        </select>
        <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-1.5 top-1/2 z-20 size-3.5 -translate-y-1/2 text-stone-400 dark:text-stone-500" />
      </span>
      <span className="relative h-full w-[4rem] shrink-0">
        <select
          id={id ? `${id}-month` : undefined}
          aria-label="Month"
          value={parts.month}
          required={required}
          disabled={disabled}
          onChange={(event) => changePart("month", event.target.value)}
          className={selectClassName()}
        >
          <option value="" disabled>Month</option>
          {MONTHS.map((month, index) => {
            const monthValue = String(index + 1).padStart(2, "0");
            return <option key={monthValue} value={monthValue}>{month}</option>;
          })}
        </select>
        <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-1.5 top-1/2 z-20 size-3.5 -translate-y-1/2 text-stone-400 dark:text-stone-500" />
      </span>
      <span className="relative h-full w-[4.5rem] shrink-0">
        <select
          id={id ? `${id}-year` : undefined}
          aria-label="Year"
          value={parts.year}
          required={required}
          disabled={disabled}
          onChange={(event) => changePart("year", event.target.value)}
          className={selectClassName()}
        >
          <option value="" disabled>Year</option>
          {years.map((year) => <option key={year} value={year}>{year}</option>)}
        </select>
        <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-1.5 top-1/2 z-20 size-3.5 -translate-y-1/2 text-stone-400 dark:text-stone-500" />
      </span>
    </div>
  );
}

export function AstroTimeSelect({
  value,
  onChange,
  showSeconds = true,
  id,
  disabled = false,
  className = "",
  name,
  required = false,
}: {
  value: string;
  onChange: (nextTime24: string) => void;
  showSeconds?: boolean;
  id?: string;
  disabled?: boolean;
  className?: string;
  name?: string;
  required?: boolean;
}) {
  const [parts, setParts] = useState(() => parseTimeParts(value));

  useEffect(() => {
    setParts(parseTimeParts(value));
  }, [value]);

  const changePart = (part: TimePart, nextValue: string) => {
    const next = { ...parts, [part]: nextValue };
    setParts(next);
    const nextTime = serializeTimeParts(next, showSeconds);
    if (nextTime) onChange(nextTime);
  };

  const togglePeriod = () => {
    const next = { ...parts, period: parts.period === "AM" ? "PM" as const : "AM" as const };
    setParts(next);
    const nextTime = serializeTimeParts(next, showSeconds);
    if (nextTime) onChange(nextTime);
  };

  const hours = Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, "0"));
  const timeSegment = (part: TimePart, label: string, options: string[], width: string) => (
    <span key={part} className={`relative h-full shrink-0 ${width}`}>
      <select
        id={id ? `${id}-${part}` : undefined}
        aria-label={label}
        value={parts[part]}
        required={required}
        disabled={disabled}
        onChange={(event) => changePart(part, event.target.value)}
        className={selectClassName()}
      >
        <option value="" disabled>{label}</option>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-1.5 top-1/2 z-20 size-3.5 -translate-y-1/2 text-stone-400 dark:text-stone-500" />
    </span>
  );

  return (
    <div id={id} role="group" aria-label="Time" className={`${PILL_CLASS} ${className}`}>
      {name && <input type="hidden" name={name} value={serializeTimeParts(parts, showSeconds)} />}
      {timeSegment("hour", "Hour", hours, "w-[3rem]")}
      {timeSegment("minute", "Minute", MINUTES_AND_SECONDS, "w-[3rem]")}
      {showSeconds && timeSegment("second", "Second", MINUTES_AND_SECONDS, "w-[3rem]")}
      <button
        type="button"
        aria-label={`Switch to ${parts.period === "AM" ? "PM" : "AM"}`}
        aria-pressed={parts.period === "PM"}
        disabled={disabled}
        onClick={togglePeriod}
        className="grid h-full min-w-[3.5rem] shrink-0 place-items-center px-1 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C05A3A]/40 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span className="rounded-lg bg-[#C05A3A]/10 px-2 py-1 text-[11px] font-semibold text-[#A94B30] dark:bg-[#C05A3A]/20 dark:text-[#F0A48B]">{parts.period}</span>
      </button>
    </div>
  );
}
