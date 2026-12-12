"use client";

import { create } from "zustand";
import type { CarterZodiac, ChartSettings, ChartStyle, CelestialLanguage, HouseSystem, MidpointPreferences, NodeType, ViewPreferences, ZodiacMode } from "@/lib/kundali-types";
import { CUSTOM_AYANAMSA_FALLBACK, normalizeCustomAyanamsaDegrees } from "@/lib/ayanamsa-utils";

export interface BirthProfile {
  id: string;
  name: string;
  sex: "male" | "female" | "not-applicable";
  date: string;
  time: string;
  lat: number;
  lng: number;
  timezone: string;
  city: string;
  notes: string;
}

interface KundaliState {
  profile: BirthProfile;
  chartStyle: ChartStyle;
  houseSystem: HouseSystem;
  houseSystemByMode: Partial<Record<ZodiacMode, HouseSystem>>;
  carterZodiac: CarterZodiac;
  midpointPreferences: MidpointPreferences;
  varga: number;
  decimalDegrees: boolean;
  nodeType: NodeType;
  ayanamsa: string;
  zodiacMode: ZodiacMode;
  customAyanamsaDegrees: number;
  customAyanamsaInitialized: boolean;
  language: CelestialLanguage;
  viewPreferences: ViewPreferences;
  setProfile: (profile: Partial<BirthProfile>) => void;
  setTime: (time: string) => void;
  setLocation: (lat: number, lng: number) => void;
  setChartStyle: (chartStyle: ChartStyle) => void;
  setHouseSystem: (houseSystem: HouseSystem) => void;
  setCarterZodiac: (carterZodiac: CarterZodiac) => void;
  setMidpointPreferences: (preferences: MidpointPreferences) => void;
  setVarga: (varga: number) => void;
  setDecimalDegrees: (decimal: boolean) => void;
  setNodeType: (nodeType: NodeType) => void;
  setAyanamsa: (ayanamsa: string, seedCustomAyanamsaDegrees?: number) => void;
  setZodiacMode: (zodiacMode: ZodiacMode) => void;
  setCustomAyanamsaDegrees: (degrees: number) => void;
  setLanguage: (language: CelestialLanguage) => void;
  setViewPreference: <K extends keyof ViewPreferences>(key: K, value: ViewPreferences[K]) => void;
  setChartSettings: (settings: ChartSettings) => void;
  adjustTime: (seconds: number) => void;
}

export function shiftBirthDate(date: string, dayOffset: number) {
  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) return date;
  const shifted = new Date(0);
  shifted.setUTCFullYear(year, month - 1, day + dayOffset);
  return `${String(shifted.getUTCFullYear()).padStart(4, "0")}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}-${String(shifted.getUTCDate()).padStart(2, "0")}`;
}

export function shiftTime(date: string, time: string, seconds: number) {
  const [hours = 0, minutes = 0, currentSeconds = 0] = time.split(":").map(Number);
  const rawTotal = (hours * 60 + minutes) * 60 + currentSeconds + seconds;
  const dayOffset = Math.floor(rawTotal / 86400);
  const total = ((rawTotal % 86400) + 86400) % 86400;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return {
    date: shiftBirthDate(date, dayOffset),
    time: [h, m, s].map((part) => String(part).padStart(2, "0")).join(":"),
  };
}

export function formatBtrOffset(seconds: number): string {
  if (seconds === 0) return "";
  const sign = seconds > 0 ? "+" : "-";
  const absolute = Math.abs(seconds);
  const days = Math.floor(absolute / 86400);
  const minutes = Math.floor((absolute % 86400) / 60);
  const parts: string[] = [];
  if (days) parts.push(`${days} day${days === 1 ? "" : "s"}`);
  if (minutes) parts.push(`${minutes} min`);
  return `${sign}${parts.join(" ")}`;
}

export function getCurrentBirthDateTime(now: Date = new Date(), timezone = "Asia/Kolkata") {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(now).map(({ type, value }) => [type, value]),
  );

  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}:${parts.second}`,
  };
}

export function getBirthDateTimeDefaults(
  profile: Pick<BirthProfile, "date" | "time">,
  now: Date = new Date(),
) {
  const isLegacySampleProfile = profile.date === "1996-08-31"
    && profile.time === "09:30:00";

  if (!isLegacySampleProfile && profile.date && profile.time) return null;

  const current = getCurrentBirthDateTime(now);
  return {
    date: isLegacySampleProfile || !profile.date ? current.date : profile.date,
    time: isLegacySampleProfile || !profile.time ? current.time : profile.time,
  };
}

export const useKundaliStore = create<KundaliState>((set) => ({
  profile: {
    id: "sujay-navghare",
    name: "",
    sex: "male",
    date: "",
    time: "",
    lat: 19.076,
    lng: 72.8777,
    timezone: "Asia/Kolkata",
    city: "Mumbai",
    notes: "",
  },
  chartStyle: "diamond",
  houseSystem: "equal",
  houseSystemByMode: {},
  carterZodiac: "nirayanaA",
  midpointPreferences: {
    mode: "hard45",
    orbConjOpp: 1.5,
    orbSquare: 1.5,
    orbSemi: 1,
    cuspReceivers: "axes",
    includeKetu: false,
    cuspPairs: false,
    includeAsteroids: false,
    onlyActivated: false,
    dialSort: false,
    planetFilter: "all",
    showAllTrees: false,
  },
  varga: 9,
  decimalDegrees: false,
  nodeType: "true",
  ayanamsa: "lahiri",
  zodiacMode: "sidereal",
  customAyanamsaDegrees: 0,
  customAyanamsaInitialized: false,
  language: "initials",
  viewPreferences: {
    showHouseLabels: false,
    showOuterPlanets: true,
    showAsteroids: false,
    showUpagrahas: true,
    showFortune: true,
    usePlanetIcons: false,
    useSignIcons: false,
    showEqualHouses: false,
    showSignDivisions: false,
    showSignNumbers: true,
    showBhavaCusps: false,
    showArudhaPadas: false,
    arudhaPadaMode: "all",
    cuspLabelSignStyle: "full",
    cuspLabelDegreeFormat: "dm",
    cuspLabelStyle: "line",
  },
  setProfile: (profile) => set((state) => ({ profile: { ...state.profile, ...profile } })),
  setTime: (time) => set((state) => ({ profile: { ...state.profile, time } })),
  setLocation: (lat, lng) => set((state) => ({ profile: { ...state.profile, lat, lng } })),
  setChartStyle: (chartStyle) => set({ chartStyle }),
  setHouseSystem: (houseSystem) => set((state) => ({
    houseSystem,
    houseSystemByMode: { ...state.houseSystemByMode, [state.zodiacMode]: houseSystem },
  })),
  setCarterZodiac: (carterZodiac) => set({ carterZodiac }),
  setMidpointPreferences: (midpointPreferences) => set({ midpointPreferences }),
  setVarga: (varga) => set({ varga }),
  setDecimalDegrees: (decimalDegrees) => set({ decimalDegrees }),
  setNodeType: (nodeType) => set({ nodeType }),
  setAyanamsa: (ayanamsa, seedCustomAyanamsaDegrees) => set((state) => {
    if (ayanamsa !== "custom" || state.customAyanamsaInitialized) return { ayanamsa };
    const seed = normalizeCustomAyanamsaDegrees(seedCustomAyanamsaDegrees ?? CUSTOM_AYANAMSA_FALLBACK)
      ?? CUSTOM_AYANAMSA_FALLBACK;
    return { ayanamsa, customAyanamsaDegrees: seed };
  }),
  setZodiacMode: (zodiacMode) => set((state) => ({
    zodiacMode,
    houseSystem: state.houseSystemByMode[zodiacMode] ?? (zodiacMode === "tropical" ? "placidus" : "equal"),
  })),
  setCustomAyanamsaDegrees: (degrees) => {
    const customAyanamsaDegrees = normalizeCustomAyanamsaDegrees(degrees);
    if (customAyanamsaDegrees !== null) set({ customAyanamsaDegrees, customAyanamsaInitialized: true });
  },
  setLanguage: (language) => set({ language }),
  setViewPreference: (key, value) => set((state) => ({
    viewPreferences: { ...state.viewPreferences, [key]: value },
  })),
  setChartSettings: (settings) => set((state) => ({
    ...settings,
    customAyanamsaInitialized: state.customAyanamsaInitialized
      || settings.customAyanamsaDegrees !== state.customAyanamsaDegrees,
    houseSystemByMode: { ...state.houseSystemByMode, [settings.zodiacMode]: settings.houseSystem },
  })),
  adjustTime: (seconds) => set((state) => {
    const shifted = shiftTime(state.profile.date, state.profile.time, seconds);
    return { profile: { ...state.profile, ...shifted } };
  }),
}));
