"use client";

import { useMemo } from "react";
import type { CelestialLanguage, EphemerisResponse } from "@/lib/kundali-types";
import { planetName } from "@/lib/astrology/localization";
import { localDateTimeToUtc } from "@/lib/astrology/timezone";
import { dashaPath } from "@/src/lib/kp/dasha";
import TwinInfoStrip from "@/components/dashboard/twin-info-strip";

const PERIOD_LABELS = ["Mahadasha", "Antardasha", "Pratyantardasha"] as const;
const PERIOD_SHORT_LABELS = ["MD", "AD", "PD"] as const;

function formatEndDate(date: Date, timezone: string) {
  const offset = timezone.match(/^([+-])(\d{2}):(\d{2})$/);
  const dateToFormat = offset
    ? new Date(date.getTime() + (offset[1] === "+" ? 1 : -1) * (Number(offset[2]) * 60 + Number(offset[3])) * 60_000)
    : date;
  const timeZone = offset ? "UTC" : timezone;
  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone,
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(dateToFormat);
  } catch {
    return `${new Intl.DateTimeFormat("en-GB", {
      timeZone: "UTC",
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(date)} UTC`;
  }
}

export default function D1SnapshotStrip({
  data,
  language,
  onViewDasha,
}: {
  data: EphemerisResponse | null;
  language: CelestialLanguage;
  onViewDasha: () => void;
}) {
  const snapshot = useMemo(() => {
    if (!data) return null;
    const moon = data.planets.find((planet) => planet.name === "Moon");
    if (!moon) return null;

    const birthTime = data.input.time.length === 5 ? `${data.input.time}:00` : data.input.time;
    const birthUtc = localDateTimeToUtc(data.input.date, birthTime, data.input.timezone);
    const periods = dashaPath(moon.longitude, birthUtc.getTime(), new Date(), 3);

    return {
      periods,
      timezone: data.input.timezone,
    };
  }, [data]);

  return (
    <TwinInfoStrip
      ariaLabel="Active Dasha"
      title="Active Dasha"
      meta={
        <button
          type="button"
          onClick={onViewDasha}
          className="inline-flex min-h-5 items-center whitespace-nowrap rounded px-1 text-xs font-medium text-[#C25934] transition-colors hover:text-[#A34624] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C25934]/40"
        >
          Detailed Vimshottari →
        </button>
      }
    >
      <div className="grid min-h-9 grid-cols-2 sm:grid-cols-3 sm:divide-x sm:divide-stone-200/80">
        {PERIOD_SHORT_LABELS.map((label, index) => {
          const period = snapshot?.periods[index];
          const lord = period?.lords[period.lords.length - 1];
          const name = lord ? planetName(lord, language === "initials" ? "en" : language) : "—";
          const endDate = period ? formatEndDate(period.end, snapshot?.timezone ?? "UTC") : null;
          const responsiveCellClass = [
            "border-r border-stone-200/80 sm:border-0",
            "",
            "col-span-2 mx-auto w-1/2 border-t border-stone-200/80 sm:col-span-1 sm:mx-0 sm:w-auto sm:border-t-0",
          ][index];

          return (
            <div key={PERIOD_LABELS[index]} className={`flex min-w-0 flex-col justify-center px-2 first:pl-0 last:pr-0 ${responsiveCellClass}`}>
              <span className="text-[11px] font-medium uppercase leading-[14px] tracking-wide text-stone-500">{label}</span>
              <span className="truncate text-sm font-semibold leading-tight text-stone-900" title={name}>{name}</span>
              {period ? (
                <time className="truncate text-[11px] font-normal leading-4 text-stone-500" dateTime={period.end.toISOString()} title={`Ends ${endDate}`}>
                  Ends {endDate}
                </time>
              ) : (
                <span className="truncate text-[11px] font-normal leading-4 text-stone-500">End date unavailable</span>
              )}
            </div>
          );
        })}
      </div>
    </TwinInfoStrip>
  );
}
