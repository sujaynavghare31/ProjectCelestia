"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, Maximize2, Settings } from "lucide-react";
import type { ChartStyle, CuspSystem, HouseSystem, ZodiacMode } from "@/lib/kundali-types";
import { AstroDateSelect, AstroTimeSelect } from "@/components/ui/astro-date-time-select";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useKundaliStore } from "@/lib/kundali-store";
import { AYANAMSA_OPTIONS } from "@/lib/ayanamsa-options";
import { CustomAyanamsaInput } from "@/components/ui/custom-ayanamsa-input";

const CHART_STYLES: Array<{ value: ChartStyle; label: string }> = [
  { value: "diamond", label: "North" },
  { value: "south", label: "South" },
  { value: "east", label: "East" },
  { value: "placidus", label: "Placidus" },
  { value: "bhava", label: "Bhava Cusps" },
];

const HOUSE_SYSTEM_OPTIONS: Record<ZodiacMode, Array<{ value: HouseSystem; label: string }>> = {
  sidereal: [
    { value: "equal", label: "Equal" },
    { value: "placidus", label: "Placidus" },
    { value: "carter", label: "Carter" },
  ],
  tropical: [
    { value: "placidus", label: "Placidus" },
    { value: "equal", label: "Equal" },
    { value: "carter", label: "Carter" },
  ],
};

function ChartStyleIcon({ style }: { style: ChartStyle }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 fill-none stroke-current" strokeWidth="1.5">
      {style === "diamond" && <path d="M12 2 22 12 12 22 2 12 12 2Zm0 0v20M2 12h20" />}
      {style === "south" && <path d="M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18" />}
      {style === "east" && <path d="M3 3h18v18H3zM12 3v18M3 12h18M3 3l18 18M21 3 3 21" />}
      {style === "placidus" && <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM2 12h20M12 2v20M5 5l14 14M19 5 5 19" />}
      {style === "bhava" && <path d="M12 2 22 12 12 22 2 12 12 2Zm0 0v20M2 12h20M6 6l12 12M18 6 6 18" />}
    </svg>
  );
}

export default function ChartControls({
  chartMode,
  chartStyle,
  onChartStyleChange,
  cuspSystem,
  onCuspSystemChange,
  onChartStylePrefetch,
  overlayTransits,
  onOverlayTransitsChange,
  ascendantLabel,
  referenceName,
  onReferenceNameChange,
  onOpenSettings,
  onMaximize,
  transitDate,
  transitTime,
  transitMode,
  onTransitDateChange,
  onTransitTimeChange,
  onTransitModeChange,
}: {
  chartMode: "transit" | "birth";
  chartStyle: ChartStyle;
  onChartStyleChange: (style: ChartStyle) => void;
  cuspSystem: CuspSystem;
  onCuspSystemChange: (system: CuspSystem) => void;
  onChartStylePrefetch: () => void;
  overlayTransits: boolean;
  onOverlayTransitsChange: (checked: boolean) => void;
  ascendantLabel: string;
  referenceName: string;
  onReferenceNameChange: (value: string) => void;
  onOpenSettings: () => void;
  onMaximize: () => void;
  transitDate: string;
  transitTime: string;
  transitMode: "current" | "specific";
  onTransitDateChange: (value: string) => void;
  onTransitTimeChange: (value: string) => void;
  onTransitModeChange: (value: "current" | "specific") => void;
}) {
  const [customPickerOpen, setCustomPickerOpen] = useState(false);
  const [draftTransitDate, setDraftTransitDate] = useState(transitDate);
  const [draftTransitTime, setDraftTransitTime] = useState(transitTime);
  const customPickerRef = useRef<HTMLFieldSetElement>(null);
  const transitLabel = chartMode === "transit" ? "Show transit labels" : "Overlay current transit";
  const transitOptions = [
    { value: "off", label: "Off", active: !overlayTransits },
    { value: "live", label: "Live", active: overlayTransits && transitMode === "current" },
    { value: "custom", label: "Custom", active: overlayTransits && transitMode === "specific" },
  ] as const;

  useEffect(() => {
    setDraftTransitDate(transitDate);
    setDraftTransitTime(transitTime);
  }, [transitDate, transitTime]);

  const applyTransitMoment = () => {
    onTransitDateChange(draftTransitDate);
    onTransitTimeChange(draftTransitTime);
    setCustomPickerOpen(false);
  };

  useEffect(() => {
    if (!customPickerOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (customPickerRef.current && !customPickerRef.current.contains(event.target as Node)) setCustomPickerOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCustomPickerOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [customPickerOpen]);

  return (
    <div className="flex flex-col justify-between gap-2 border-b border-border bg-muted/10 p-2.5 sm:gap-2.5 sm:p-3 lg:min-h-[104px] lg:gap-2 lg:px-3 lg:py-1">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between lg:flex-nowrap">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 lg:flex-nowrap lg:gap-x-2">
          <div className="min-w-0">
            <p className="whitespace-nowrap text-sm font-semibold" title="Primary chart · D1">D1 · Rashi</p>
            <p className="mt-0.5 whitespace-nowrap text-xs text-muted-foreground" title={chartMode === "transit" ? "Live moment chart" : "Birth chart"}>{chartMode === "transit" ? "Current Sky · Prashna" : "Natal Chart"}</p>
          </div>
          <span aria-label={ascendantLabel} title={ascendantLabel} className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-primary/30 bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground lg:shrink-0">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
            <span className="max-w-[92px] truncate whitespace-nowrap">{ascendantLabel}</span>
          </span>
        </div>
        <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2 sm:w-auto sm:shrink-0 sm:justify-end">
          <fieldset
            ref={customPickerRef}
            title={chartMode === "transit"
              ? "This chart already shows current-sky positions; enable labels to mark them with T and degrees."
              : "Draw a current or date-specific transit sky over the birth chart."}
            className="relative min-w-0 w-auto"
          >
            <legend className="sr-only">{transitLabel}</legend>
            <div className="inline-flex items-center gap-1.5">
              <span className="hidden text-[10px] font-medium text-muted-foreground lg:inline">Transit:</span>
              <div role="radiogroup" aria-label="Transit overlay" className="inline-flex max-w-full items-center rounded-full bg-background/70 p-0.5">
              {transitOptions.map(({ value, label, active }) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={`${label} transit overlay`}
                  onClick={() => {
                    if (value === "off") {
                      onOverlayTransitsChange(false);
                      setCustomPickerOpen(false);
                      return;
                    }
                    onTransitModeChange(value === "live" ? "current" : "specific");
                    onOverlayTransitsChange(true);
                    setCustomPickerOpen(value === "custom");
                  }}
                  className={`inline-flex min-h-11 items-center rounded-full px-2.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 lg:min-h-9 ${active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
                >
                  {label}
                </button>
              ))}
              </div>
            </div>
            {overlayTransits && transitMode === "specific" && customPickerOpen && (
              <div className="absolute right-0 top-full z-30 mt-2 flex w-full max-w-[min(34rem,calc(100vw-2rem))] flex-wrap items-end gap-2 rounded-xl border border-border bg-card p-3 shadow-lg sm:w-[34rem]">
                <label className="flex min-w-[200px] flex-1 flex-col gap-1 text-xs font-medium text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-3.5" /> Transit date</span>
                  <AstroDateSelect id="transit-date" value={draftTransitDate} onChange={setDraftTransitDate} />
                </label>
                <label className="flex min-w-[200px] flex-1 flex-col gap-1 text-xs font-medium text-muted-foreground">
                  Local time
                  <AstroTimeSelect id="transit-time" value={draftTransitTime} onChange={setDraftTransitTime} />
                </label>
                <button type="button" onClick={applyTransitMoment} disabled={!draftTransitDate || !draftTransitTime} className="h-10 rounded-lg bg-[#C05A3A] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#A94B30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/40 disabled:cursor-not-allowed disabled:opacity-50">Apply</button>
              </div>
            )}
          </fieldset>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Chart settings"
            title="Customize Zodiac system, House cusps, Upagrahas & chart labels"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#C05A3A]/40 bg-[#FDF2EC] px-3 text-xs font-semibold text-[#B44E2F] transition-colors hover:bg-[#FBE6DA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/40 sm:text-sm lg:px-2 lg:text-xs"
          >
            <Settings aria-hidden="true" className="size-4 shrink-0" />
            Chart settings
          </button>
          <button
            type="button"
            onClick={onMaximize}
            aria-label="Expand chart to fullscreen"
            title="Expand chart to fullscreen"
            className="grid size-11 place-items-center rounded-xl border border-border bg-card text-muted-foreground transition hover:border-primary/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 lg:size-9"
          >
            <Maximize2 className="size-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-2 lg:min-h-9 lg:pt-1">
        <fieldset className="min-w-0">
          <legend className="sr-only">Chart style</legend>
          <div role="radiogroup" aria-label="Chart style" className="inline-flex max-w-full flex-wrap items-center gap-0.5 rounded-2xl bg-background/70 p-0.5 lg:gap-0">
            {CHART_STYLES.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={chartStyle === value}
                aria-label={`${label}${value === "diamond" ? " / Diamond" : ""} chart`}
                onMouseEnter={() => {
                  if (value === "bhava") onChartStylePrefetch();
                }}
                onFocus={() => {
                  if (value === "bhava") onChartStylePrefetch();
                }}
                onClick={() => onChartStyleChange(value)}
                className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 lg:min-h-9 lg:gap-1 lg:px-1 ${chartStyle === value ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
              >
                <ChartStyleIcon style={value} />
                {label}
              </button>
            ))}
          </div>
        </fieldset>

        {chartStyle === "bhava" && (
          <label className="flex h-11 min-w-0 items-center gap-2 rounded-xl border border-input bg-card px-3 text-xs font-medium text-muted-foreground lg:h-9 lg:w-[150px] lg:flex-none">
            <span className="shrink-0">Cusps:</span>
            <select
              aria-label="Bhava cusp system"
              value={cuspSystem}
              onChange={(event) => onCuspSystemChange(event.target.value as CuspSystem)}
              className="min-w-0 flex-1 appearance-none bg-transparent text-xs font-semibold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <option value="placidus">Placidus</option>
              <option value="kp">KP (Krishnamurti)</option>
              <option value="sripati">Sripati</option>
              <option value="equal">Equal</option>
              <option value="carter">Carter</option>
            </select>
          </label>
        )}

        {chartStyle !== "bhava" && <div className="w-full min-w-[160px] max-w-[210px] sm:w-auto xl:w-[160px] xl:max-w-[160px]">
          <Select value={referenceName} onValueChange={onReferenceNameChange}>
            <SelectTrigger aria-label="D1 reference lagna" className="h-11 w-full rounded-lg bg-card pr-9 text-xs lg:h-9">
              <span className="text-muted-foreground">Ref:</span>
              <span className="ml-1"><SelectValue /></span>
            </SelectTrigger>
            <SelectContent className="z-[110] !bg-card !text-foreground shadow-md">
              <SelectGroup>
                <SelectLabel>Reference Lagna</SelectLabel>
                <SelectItem value="Ascendant">Ascendant</SelectItem>
              </SelectGroup>
              <SelectGroup>
                <SelectLabel>Planet reference</SelectLabel>
                <SelectItem value="Sun">Sun</SelectItem>
                <SelectItem value="Moon">Moon</SelectItem>
                <SelectItem value="Jupiter">Jupiter</SelectItem>
              </SelectGroup>
              <SelectGroup>
                <SelectLabel>House reference</SelectLabel>
                {Array.from({ length: 12 }, (_, index) => (
                  <SelectItem key={index} value={`house:${index + 1}`}>House {index + 1}</SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>}
      </div>

    </div>
  );
}

export function CoreCalculationControls({ ayanamsaDegrees }: { ayanamsaDegrees?: number }) {
  const zodiacMode = useKundaliStore((state) => state.zodiacMode);
  const setZodiacMode = useKundaliStore((state) => state.setZodiacMode);
  const ayanamsa = useKundaliStore((state) => state.ayanamsa);
  const setAyanamsa = useKundaliStore((state) => state.setAyanamsa);
  const customAyanamsaDegrees = useKundaliStore((state) => state.customAyanamsaDegrees);
  const setCustomAyanamsaDegrees = useKundaliStore((state) => state.setCustomAyanamsaDegrees);
  const houseSystem = useKundaliStore((state) => state.houseSystem);
  const setHouseSystem = useKundaliStore((state) => state.setHouseSystem);

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1.5" aria-label="Core calculation controls">
      <fieldset className="w-full min-w-0 sm:w-auto">
        <legend className="sr-only">Zodiac system</legend>
        <div className="inline-flex rounded-xl bg-muted p-0.5">
          <button type="button" aria-pressed={zodiacMode === "sidereal"} onClick={() => setZodiacMode("sidereal")} className={`h-8 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${zodiacMode === "sidereal" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
            Vedic · Nirayana
          </button>
          <button type="button" aria-pressed={zodiacMode === "tropical"} onClick={() => setZodiacMode("tropical")} className={`h-8 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${zodiacMode === "tropical" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
            Western · Sayana
          </button>
        </div>
      </fieldset>
      {zodiacMode === "sidereal" && (
        <div className="flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-card px-2 text-[11px] text-muted-foreground">
          <span>Ayanamsa</span>
          <span className="relative inline-flex min-w-0 items-center">
            <Select value={ayanamsa} onValueChange={(value) => setAyanamsa(value, ayanamsaDegrees)}>
              <SelectTrigger
                aria-label="Ayanamsa"
                title="Ayanamsa"
                className="h-6 w-[145px] min-w-0 rounded-none border-0 bg-transparent p-0 text-[11px] font-semibold shadow-none focus-visible:ring-0"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" side="bottom" sideOffset={6} align="start" avoidCollisions={false} className="z-[110] !bg-card !text-foreground shadow-md">
                {AYANAMSA_OPTIONS.map(({ value, label }) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
              </SelectContent>
            </Select>
          </span>
          <span className="inline-flex items-center border-l border-border pl-1.5">
            {ayanamsa === "custom" ? (
              <>
                <CustomAyanamsaInput value={customAyanamsaDegrees} onCommit={setCustomAyanamsaDegrees} />
                <span aria-hidden="true" className="font-mono text-[10px] tabular-nums text-muted-foreground">°</span>
              </>
            ) : (
              <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
                {ayanamsaDegrees === undefined ? "—" : `${ayanamsaDegrees.toFixed(2)}°`}
              </span>
            )}
          </span>
        </div>
      )}
      <label className="flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-card px-2 text-[11px] text-muted-foreground">
        <span>{zodiacMode === "sidereal" ? "Bhava cusps" : "House system"}</span>
        <Select
          value={houseSystem}
          onValueChange={(value) => {
            const next = value as "placidus" | "carter" | "equal";
            setHouseSystem(next);
            if (next === "carter") useKundaliStore.getState().setCarterZodiac("nirayanaA");
          }}
        >
          <SelectTrigger aria-label={zodiacMode === "sidereal" ? "Bhava cusps" : "House system"} className="h-6 w-[100px] min-w-0 rounded-none border-0 bg-transparent p-0 text-[11px] font-semibold shadow-none focus-visible:ring-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper" side="bottom" sideOffset={6} align="start" avoidCollisions={false} className="z-[110] !bg-card !text-foreground shadow-md">
            {HOUSE_SYSTEM_OPTIONS[zodiacMode].map(({ value, label }) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
          </SelectContent>
        </Select>
      </label>
    </div>
  );
}
