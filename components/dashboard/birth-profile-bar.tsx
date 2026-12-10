"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Clock3, Orbit, Save } from "lucide-react";
import { AstroDateSelect, AstroTimeSelect } from "@/components/ui/astro-date-time-select";
import KundaliDashboardProfileFields, { ChartNotesButton } from "@/components/kundali-dashboard-profile-fields";
import { formatBirthDate } from "@/components/charts/chart-display-helpers";
import { hasBirthProfileChartChanges, mergeExternalBirthProfile } from "@/components/dashboard/birth-profile-draft";
import { getCurrentBirthDateTime, type BirthProfile } from "@/lib/kundali-store";
import { getTimezoneOffsetHours } from "@/lib/astrology/timezone";
import { DEFAULT_PLACE, formatPlaceLabel, type Place } from "@/src/lib/geocode/place";

const PlaceSearch = dynamic(() => import("@/src/components/place/PlaceSearch"), {
  loading: () => <div className="h-10 min-w-0 animate-pulse rounded-xl border border-input bg-muted/40" aria-hidden="true" />,
});

const TIMEZONE_OFFSET_ZONES = [
  "Etc/GMT+12", "Etc/GMT+11", "Pacific/Marquesas", "Pacific/Honolulu", "America/Anchorage",
  "Etc/GMT+8", "Etc/GMT+7", "Etc/GMT+6", "Etc/GMT+5", "Etc/GMT+4", "America/St_Johns",
  "Etc/GMT+3", "Etc/GMT+2", "Etc/GMT+1", "UTC", "Etc/GMT-1", "Etc/GMT-2", "Etc/GMT-3",
  "Asia/Tehran", "Etc/GMT-4", "Asia/Kabul", "Etc/GMT-5", "Asia/Kolkata", "Asia/Kathmandu",
  "Etc/GMT-6", "Asia/Yangon", "Etc/GMT-7", "Etc/GMT-8", "Australia/Eucla", "Etc/GMT-9",
  "Australia/Darwin", "Etc/GMT-10", "Australia/Lord_Howe", "Etc/GMT-11", "Etc/GMT-12",
  "Pacific/Chatham", "Pacific/Tongatapu", "Pacific/Kiritimati",
] as const;

export type BirthProfileDraftValidation = {
  locationMode: "city" | "coords";
  placeSelectionInvalid: boolean;
  coordinatesValid: boolean;
};

function timezoneOffsetLabel(offsetHours: number) {
  const totalMinutes = Math.round(offsetHours * 60);
  const absoluteMinutes = Math.abs(totalMinutes);
  const sign = totalMinutes < 0 ? "-" : "+";
  return `${sign}${String(Math.floor(absoluteMinutes / 60)).padStart(2, "0")}:${String(absoluteMinutes % 60).padStart(2, "0")}`;
}

export default function BirthProfileBar({
  profile,
  submittedProfile,
  syncRevision,
  savedProfileId,
  savingProfile,
  profileActionError,
  profileActionMessage,
  onClearBtrOffset,
  onDraftChange,
  onCalculate,
  onSave,
}: {
  profile: BirthProfile;
  submittedProfile: BirthProfile | null;
  syncRevision: number;
  savedProfileId: string | null;
  savingProfile: boolean;
  profileActionError: string | null;
  profileActionMessage: string | null;
  onClearBtrOffset: () => void;
  onDraftChange: (draft: BirthProfile, validation: BirthProfileDraftValidation) => void;
  onCalculate: (draft: BirthProfile, validation: BirthProfileDraftValidation) => boolean;
  onSave: (draft: BirthProfile, validation: BirthProfileDraftValidation) => void;
}) {
  const [draftProfile, setDraftProfile] = useState(profile);
  const draftRef = useRef(draftProfile);
  const [profileCollapsed, setProfileCollapsed] = useState(true);
  const [locationMode, setLocationMode] = useState<"city" | "coords">("city");
  const [coordinateDraft, setCoordinateDraft] = useState(() => ({
    latitude: String(profile.lat),
    longitude: String(profile.lng),
    timezone: profile.timezone,
  }));
  const [placeSelectionInvalid, setPlaceSelectionInvalid] = useState(false);
  const [coordinatesValid, setCoordinatesValid] = useState(true);
  const validationRef = useRef<BirthProfileDraftValidation>({
    locationMode: "city",
    placeSelectionInvalid: false,
    coordinatesValid: true,
  });
  const lastSyncRevision = useRef(syncRevision);
  const lastProfile = useRef(profile);
  const cityProfileRef = useRef(profile);
  const setDraft = useCallback((next: BirthProfile) => {
    draftRef.current = next;
    setDraftProfile(next);
    onDraftChange(next, validationRef.current);
  }, [onDraftChange]);
  const updateDraft = useCallback((patch: Partial<BirthProfile>) => {
    setDraft({ ...draftRef.current, ...patch });
  }, [setDraft]);
  const updateValidation = useCallback((next: Partial<BirthProfileDraftValidation>) => {
    const validation = { ...validationRef.current, ...next };
    validationRef.current = validation;
    setPlaceSelectionInvalid(validation.placeSelectionInvalid);
    setCoordinatesValid(validation.coordinatesValid);
    onDraftChange(draftRef.current, validation);
  }, [onDraftChange]);

  useEffect(() => {
    const previousProfile = lastProfile.current;
    lastProfile.current = profile;
    if (lastSyncRevision.current === syncRevision) {
      const nextDraft = mergeExternalBirthProfile(previousProfile, profile, draftRef.current);
      cityProfileRef.current = locationMode === "city"
        ? nextDraft
        : mergeExternalBirthProfile(previousProfile, profile, cityProfileRef.current);
      setCoordinateDraft((current) => ({
        latitude: current.latitude === String(previousProfile.lat) ? String(profile.lat) : current.latitude,
        longitude: current.longitude === String(previousProfile.lng) ? String(profile.lng) : current.longitude,
        timezone: current.timezone === previousProfile.timezone ? profile.timezone : current.timezone,
      }));
      if (nextDraft === draftRef.current) return;
      draftRef.current = nextDraft;
      setDraftProfile(nextDraft);
      onDraftChange(nextDraft, validationRef.current);
      return;
    }
    lastSyncRevision.current = syncRevision;
    draftRef.current = profile;
    cityProfileRef.current = profile;
    setDraftProfile(profile);
    setCoordinateDraft({
      latitude: String(profile.lat),
      longitude: String(profile.lng),
      timezone: profile.timezone,
    });
    setLocationMode("city");
    setProfileCollapsed(true);
    const validation: BirthProfileDraftValidation = {
      locationMode: "city",
      placeSelectionInvalid: false,
      coordinatesValid: true,
    };
    validationRef.current = validation;
    setPlaceSelectionInvalid(false);
    setCoordinatesValid(true);
    onDraftChange(profile, validation);
  }, [locationMode, profile, syncRevision, onDraftChange]);

  const latitude = coordinateDraft.latitude.trim() ? Number(coordinateDraft.latitude) : Number.NaN;
  const longitude = coordinateDraft.longitude.trim() ? Number(coordinateDraft.longitude) : Number.NaN;
  const nextCoordinatesValid = Number.isFinite(latitude) && latitude >= -90 && latitude <= 90
    && Number.isFinite(longitude) && longitude >= -180 && longitude <= 180;
  const timezoneOffsetFallback = useMemo(getCurrentBirthDateTime, []);
  const timezoneOffsetOptions = useMemo(() => {
    const zonesByOffset = new Map<number, string>();
    const date = draftProfile.date || timezoneOffsetFallback.date;
    const time = draftProfile.time || timezoneOffsetFallback.time;
    for (const timezone of [coordinateDraft.timezone, ...TIMEZONE_OFFSET_ZONES]) {
      const offsetMinutes = Math.round(getTimezoneOffsetHours(date, time, timezone) * 60);
      if (!zonesByOffset.has(offsetMinutes)) zonesByOffset.set(offsetMinutes, timezone);
    }
    return [...zonesByOffset.entries()]
      .sort(([left], [right]) => left - right)
      .map(([offsetMinutes, timezone]) => ({ timezone, label: timezoneOffsetLabel(offsetMinutes / 60) }));
  }, [coordinateDraft.timezone, draftProfile.date, draftProfile.time, timezoneOffsetFallback]);
  const profilePlace = useMemo<Place>(() => {
    if (
      draftProfile.city === "Mumbai"
      && Math.abs(draftProfile.lat - DEFAULT_PLACE.latitude) < 0.001
      && Math.abs(draftProfile.lng - DEFAULT_PLACE.longitude) < 0.001
      && draftProfile.timezone === DEFAULT_PLACE.timezone
    ) return DEFAULT_PLACE;
    return {
      name: draftProfile.city || "Custom coordinates",
      country: "",
      latitude: draftProfile.lat,
      longitude: draftProfile.lng,
      timezone: draftProfile.timezone,
      source: "custom",
    };
  }, [draftProfile.city, draftProfile.lat, draftProfile.lng, draftProfile.timezone]);
  const validation = {
    ...validationRef.current,
    placeSelectionInvalid,
    coordinatesValid: locationMode === "coords" ? nextCoordinatesValid : coordinatesValid,
  };
  const effectiveProfile = locationMode === "coords"
    ? {
      ...draftProfile,
      city: "Custom coordinates",
      lat: latitude,
      lng: longitude,
      timezone: coordinateDraft.timezone,
    }
    : draftProfile;
  const chartInputsChanged = hasBirthProfileChartChanges(draftProfile, submittedProfile, placeSelectionInvalid);

  const handlePlaceChange = useCallback((place: Place) => {
    const next = {
      ...draftRef.current,
      city: formatPlaceLabel(place),
      lat: place.latitude,
      lng: place.longitude,
      timezone: place.timezone,
    };
    cityProfileRef.current = next;
    setDraft(next);
    updateValidation({ placeSelectionInvalid: false });
  }, [setDraft, updateValidation]);
  const switchLocationMode = (nextMode: "city" | "coords") => {
    if (nextMode === "coords" && locationMode === "city") {
      cityProfileRef.current = draftRef.current;
      setCoordinateDraft({
        latitude: String(draftRef.current.lat),
        longitude: String(draftRef.current.lng),
        timezone: draftRef.current.timezone,
      });
    } else if (nextMode === "city" && locationMode === "coords") {
      setDraft(cityProfileRef.current);
    }
    setLocationMode(nextMode);
    updateValidation({ locationMode: nextMode });
  };
  const updateCoordinate = (key: "latitude" | "longitude", value: string) => {
    const nextCoordinates = { ...coordinateDraft, [key]: value };
    setCoordinateDraft(nextCoordinates);
    const nextLatitude = nextCoordinates.latitude.trim() ? Number(nextCoordinates.latitude) : Number.NaN;
    const nextLongitude = nextCoordinates.longitude.trim() ? Number(nextCoordinates.longitude) : Number.NaN;
    const valid = Number.isFinite(nextLatitude) && nextLatitude >= -90 && nextLatitude <= 90
      && Number.isFinite(nextLongitude) && nextLongitude >= -180 && nextLongitude <= 180;
    const patch: Partial<BirthProfile> = { timezone: nextCoordinates.timezone };
    if (Number.isFinite(nextLatitude)) patch.lat = nextLatitude;
    if (Number.isFinite(nextLongitude)) patch.lng = nextLongitude;
    updateDraft(patch);
    updateValidation({ coordinatesValid: valid });
  };
  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (onCalculate(effectiveProfile, validation)) setProfileCollapsed(true);
  };

  return (
    <section aria-label="Birth chart controls" className="shrink-0 rounded-xl border border-border bg-card text-card-foreground shadow-sm md:rounded-2xl md:border-stone-200/80 md:shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-4 pt-3 xl:hidden">
        <div id="chart-profile" className="flex items-center gap-2 scroll-mt-4">
          <span className="grid size-7 place-items-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"><Orbit className="size-4" /></span>
          <p className="text-xs font-semibold">Chart profile</p>
        </div>
      </div>
      {profileCollapsed && (
        <div className="mx-4 mb-2 flex min-h-11 items-center justify-between gap-3 rounded-lg bg-muted/50 px-3 py-1.5 md:hidden">
          <p className="min-w-0 flex-1 break-words text-xs font-medium leading-5" title={`${draftProfile.name} · ${formatBirthDate(draftProfile.date)} · ${draftProfile.time} · ${draftProfile.city}`}>
            {draftProfile.name} · {formatBirthDate(draftProfile.date)} · {draftProfile.time} · {draftProfile.city}
          </p>
          <button
            type="button"
            onClick={() => setProfileCollapsed(false)}
            aria-label="Edit birth chart details"
            className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-3 text-xs font-semibold text-primary transition hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            Edit
          </button>
        </div>
      )}
      <form onSubmit={handleSubmit} className={`${profileCollapsed ? "hidden md:block" : ""} min-w-0`}>
        <div className="flex flex-col gap-3 px-4 py-3.5 xl:flex-row xl:items-end">
          <div className="grid min-w-0 flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <KundaliDashboardProfileFields
              profileName={draftProfile.name}
              onChangeName={(name) => updateDraft({ name })}
            />
            <label className="flex min-w-0 flex-col text-xs font-medium text-slate-700 dark:text-slate-300">Birth date
              <AstroDateSelect id="birth-date" value={draftProfile.date} required className="mt-1 w-full" onChange={(date) => {
                onClearBtrOffset();
                updateDraft({ date });
              }} />
            </label>
            <div className="min-w-0">
              <div className="flex h-5 min-w-0 items-center justify-between gap-1">
                <label htmlFor="birth-time" className="truncate text-xs font-medium text-slate-700 dark:text-slate-300">Birth time</label>
                <button
                  type="button"
                  title="Set to current live moment"
                  onClick={() => {
                    const current = getCurrentBirthDateTime(new Date(), draftProfile.timezone);
                    onClearBtrOffset();
                    updateDraft(current);
                  }}
                  className="inline-flex h-5 shrink-0 items-center gap-1 rounded-full border border-stone-200/80 bg-stone-50 px-2 text-[10px] font-semibold text-stone-600 transition-colors hover:border-[#C05A3A]/40 hover:bg-[#FDF2EC] hover:text-[#A9472A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/40 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300"
                >
                  <Clock3 aria-hidden="true" className="size-3" />
                  Now
                </button>
              </div>
              <AstroTimeSelect id="birth-time" value={draftProfile.time} required className="mt-1 w-full" onChange={(time) => {
                onClearBtrOffset();
                updateDraft({ time });
              }} />
            </div>
            <div className="min-w-0">
              <div className="flex h-5 min-w-0 items-center justify-between gap-1">
                <span className="truncate text-xs font-medium text-slate-700 dark:text-slate-300">
                  {locationMode === "city" ? "Birth city" : "Coordinates"}
                </span>
                <div role="group" aria-label="Birth location mode" className="inline-flex h-5 shrink-0 items-center rounded-md bg-stone-100 p-0.5 text-[11px] font-medium dark:bg-stone-800">
                  {([
                    { value: "city", label: "City" },
                    { value: "coords", label: "Coords" },
                  ] as const).map(({ value, label }) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={locationMode === value}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => switchLocationMode(value)}
                      className={`h-full rounded px-1.5 leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/40 ${locationMode === value ? "bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-stone-100" : "text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-100"}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className={locationMode === "city" ? "min-w-0" : "hidden"}>
                <PlaceSearch
                  label="Birth city"
                  value={profilePlace}
                  onChange={handlePlaceChange}
                  onInvalidDraftChange={(invalid: boolean) => updateValidation({ placeSelectionInvalid: invalid })}
                  compact
                  hideLabel
                  active={locationMode === "city"}
                  showCoordinateControl={false}
                />
              </div>
              {locationMode === "coords" && (
                <div className="inline-flex h-10 w-full min-w-0 items-center divide-x divide-stone-200/80 overflow-hidden rounded-xl border border-stone-200 bg-white text-stone-900 focus-within:border-[#C05A3A] focus-within:ring-2 focus-within:ring-[#C05A3A]/30 dark:divide-stone-700/80 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100">
                  <input
                    aria-label="Latitude"
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min="-90"
                    max="90"
                    required
                    aria-invalid={!Number.isFinite(latitude) || latitude < -90 || latitude > 90}
                    placeholder="Lat"
                    value={coordinateDraft.latitude}
                    onChange={(event) => updateCoordinate("latitude", event.target.value)}
                    className="h-full min-w-0 flex-1 bg-transparent px-2 text-center text-xs tabular-nums text-stone-800 outline-none placeholder:text-stone-400 focus-visible:bg-stone-50/80 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus-visible:bg-stone-800/70"
                  />
                  <input
                    aria-label="Longitude"
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min="-180"
                    max="180"
                    required
                    aria-invalid={!Number.isFinite(longitude) || longitude < -180 || longitude > 180}
                    placeholder="Lng"
                    value={coordinateDraft.longitude}
                    onChange={(event) => updateCoordinate("longitude", event.target.value)}
                    className="h-full min-w-0 flex-1 bg-transparent px-2 text-center text-xs tabular-nums text-stone-800 outline-none placeholder:text-stone-400 focus-visible:bg-stone-50/80 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus-visible:bg-stone-800/70"
                  />
                  <span className="relative h-full min-w-0 flex-[1.15]">
                    <select
                      aria-label="Timezone / UTC offset"
                      title={coordinateDraft.timezone}
                      required
                      value={coordinateDraft.timezone}
                      onChange={(event) => {
                        const timezone = event.target.value;
                        setCoordinateDraft((current) => ({ ...current, timezone }));
                        updateDraft({ timezone });
                      }}
                      className="h-full w-full min-w-0 appearance-none bg-transparent px-1.5 pr-4 text-center text-xs tabular-nums text-stone-800 outline-none focus-visible:bg-stone-50/80 dark:text-stone-100 dark:focus-visible:bg-stone-800/70"
                    >
                      {timezoneOffsetOptions.map(({ timezone, label }) => (
                        <option key={timezone} value={timezone}>{label}</option>
                      ))}
                    </select>
                    <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-1 top-1/2 size-3.5 -translate-y-1/2 text-stone-400 dark:text-stone-500" />
                  </span>
                </div>
              )}
            </div>
          </div>
          <span aria-hidden="true" className="mb-1 hidden h-8 w-px shrink-0 self-end bg-stone-200 dark:bg-stone-700 xl:block" />
          <div className="grid shrink-0 grid-cols-4 items-end gap-2 xl:w-[416px]">
            <label className="flex min-w-0 flex-col text-xs font-medium text-slate-700 dark:text-slate-300">Gender
              <span role="group" aria-label="Gender" className="mt-1 inline-flex h-10 w-full box-border items-center rounded-xl border border-stone-200/80 bg-stone-100 p-1 dark:border-stone-700 dark:bg-stone-800">
                {([
                  { value: "male", label: "M", ariaLabel: "Male" },
                  { value: "female", label: "F", ariaLabel: "Female" },
                ] as const).map(({ value, label, ariaLabel }) => {
                  const active = draftProfile.sex.toLowerCase() === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-label={ariaLabel}
                      aria-pressed={active}
                      title={ariaLabel}
                      onClick={() => updateDraft({ sex: value })}
                      className={`h-full min-w-0 flex-1 rounded-lg text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/40 ${active ? "bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-stone-100" : "text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-100"}`}
                    >
                      {label}
                    </button>
                  );
                })}
              </span>
            </label>
            <ChartNotesButton profileNotes={draftProfile.notes} onNotesChange={(notes) => updateDraft({ notes })} />
            <button type="submit" title="Calculate chart" className={`inline-flex h-10 w-full min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-slate-900 px-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500/40 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200 ${chartInputsChanged ? "ring-2 ring-amber-400/60 ring-offset-1 ring-offset-card" : ""}`}>
              Calculate
              {chartInputsChanged && <><span className="sr-only">Chart inputs changed since calculation</span><span aria-hidden="true" className="size-1.5 rounded-full bg-amber-200" /></>}
            </button>
            <button type="button" title="Save chart" onClick={() => onSave(effectiveProfile, validation)} disabled={savingProfile} className="inline-flex h-10 w-full min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-[#C05A3A] px-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#AA4C30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/40 disabled:cursor-wait disabled:opacity-60">
              <Save aria-hidden="true" className="size-3.5 shrink-0" />
              {savingProfile ? "Saving…" : savedProfileId ? "Update" : "Save"}
            </button>
          </div>
        </div>
      </form>
      {profileActionError && <p role="alert" className="mt-2 text-xs text-rose-800 dark:text-rose-200">{profileActionError}</p>}
      {profileActionMessage && <p role="status" className="mt-2 text-xs text-emerald-700 dark:text-emerald-300">{profileActionMessage}</p>}
    </section>
  );
}
