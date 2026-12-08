"use client";

import TabErrorBoundary from "@/components/ui/tab-error-boundary";
import { AstroDateSelect, AstroTimeSelect } from "@/components/ui/astro-date-time-select";
import KundaliDashboardProfileFields, { ChartNotesButton } from "@/components/kundali-dashboard-profile-fields";
import { memo, Suspense, useCallback, useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { useOptionalAuth } from "@/lib/auth-client";
import { POINT_CATALOG } from "@/src/lib/points/catalog";
import { useAvailablePointKeys, usePointPositions } from "@/src/lib/points/client";
import { OTHER_VARGA_KEYS, vargaDefinition, vargaShortLabel, type VargaKey } from "@/src/lib/vargas/engine";
import {
  Activity,
  AlertCircle,
  ChevronDown,
  Clock3,
  Crosshair,
  Info,
  LoaderCircle,
  Maximize2,
  Minimize2,
  Orbit,
  Save,
  X,
} from "lucide-react";
import Link from "next/link";
import { DASHBOARD_PATHS } from "@/lib/seo/routes";
import type { CarterZodiac, ChartSettings, ChartStyle, CelestialLanguage, CuspSystem, EphemerisResponse, HouseSystem, MidpointPreferences, PlanetPosition, ViewPreferences } from "@/lib/kundali-types";
import ChartControls, { CoreCalculationControls } from "@/components/ChartControls";
import { SvgChart } from "@/components/charts/kundali-svg-chart";
export { SvgChart } from "@/components/charts/kundali-svg-chart";
import PlanetTable from "@/components/charts/planet-positions-table";
import { PanchangStrip } from "@/components/dashboard/panchang-strip";
import { SIGNS, chartPlanetVisible, chartPointVisible, degreeToDms, formatBirthDate, formatBtrTime, getReferenceHouse, getSignHouse, getVargaSign, normalizeDegrees, normalizeSign, planetAtLongitude } from "@/components/charts/chart-display-helpers";
import { getBirthDateTimeDefaults, getCurrentBirthDateTime, useKundaliStore, type BirthProfile } from "@/lib/kundali-store";
import { PROFILE_DRAFT_STORAGE_KEY } from "@/lib/astrology/profile-draft";
import { formatPlanetDegree, nakshatraName, planetName, signName } from "@/lib/astrology/localization";
import { getBirthDateTimeError } from "@/lib/astrology/ephemeris-input";
import { getTimezoneOffsetHours } from "@/lib/astrology/timezone";
import { readSavedAstrologyConfig } from "@/lib/astrology/config-storage";
import { createEphemerisUrl, fetchEphemeris } from "@/lib/astrology/ephemeris-client";
import { calculateCarterCusps, getCarterPlacementCusps, placeInCarterHouses } from "@/lib/astrology/carter-chart";
import { CUSP_SIGNS, cuspLabels } from "@/lib/astrology/cusp-labels";
import { calculateKharaPoints } from "@/lib/astrology/khara-points";
import KharaStrip from "@/components/dashboard/khara-strip";
import { buildChartViewModel } from "@/src/lib/chart/bhava";
import { northChartViewBox } from "@/lib/astrology/north-chart-layout";
import { DEFAULT_PLACE, formatPlaceLabel, type Place } from "@/src/lib/geocode/place";
import dynamic from "next/dynamic";
import { readAnalysisPreferences, writeAnalysisPreferences } from "@/lib/astrology/analysis-preferences";
import { createMidpointReport, visibleMidpointRows, visibleMidpointTrees } from "@/lib/astrology/midpoint-chart";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import EphemerisLoader from "@/components/dashboard-tabs/ephemeris-loader";
import CelestiaLoader from "@/components/ui/CelestiaLoader";
import {
  clearCachedSavedProfiles,
  consumeSelectedSavedProfileHandoff,
  fetchSavedProfile,
  getCachedSavedProfiles,
  updateCachedSavedProfile,
  type SavedProfile,
} from "@/lib/saved-profiles-cache";

const JamakkolTab = dynamic(() => import("@/components/dashboard-tabs/jamakkol-tab"), {
  ssr: false,
  loading: () => (
    <div role="status" className="grid min-h-48 place-items-center rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
      <span className="inline-flex items-center gap-2"><LoaderCircle aria-hidden="true" className="size-4 animate-spin" />Loading Jamakkol…</span>
    </div>
  ),
});
const VedicHoraryTab = dynamic(() => import("@/components/dashboard-tabs/vedic-horary-tab"), {
  ssr: false,
  loading: () => (
    <div role="status" className="grid min-h-48 place-items-center rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
      <span className="inline-flex items-center gap-2"><LoaderCircle aria-hidden="true" className="size-4 animate-spin" />Loading Vedic Horary…</span>
    </div>
  ),
});

const ChartSettingsDrawer = dynamic(
  () => import("@/components/kundali-dashboard-dialogs").then((module) => module.ChartSettingsDrawer),
  { loading: () => <CelestiaLoader label="Loading Chart Settings…" compact tone="dashboard" /> },
);
const PlaceSearch = dynamic(() => import("@/src/components/place/PlaceSearch"), {
  loading: () => (
    <div className="h-10 min-w-0 animate-pulse rounded-xl border border-input bg-muted/40" aria-hidden="true" />
  ),
});
const SaveChartDialog = dynamic(
  () => import("@/components/kundali-dashboard-dialogs").then((module) => module.SaveChartDialog),
  { loading: () => <CelestiaLoader label="Loading saved chart form…" compact tone="dashboard" /> },
);
const DashaTab = dynamic(() => import("@/components/dashboard-tabs/DashaDashboard"), {
  loading: () => <CelestiaLoader label="Preparing Dasha Systems…" sublabel="Loading planetary period calculations…" tone="dashboard" />,
});
const TIMEZONE_OFFSET_ZONES = [
  "Etc/GMT+12",
  "Etc/GMT+11",
  "Pacific/Marquesas",
  "Pacific/Honolulu",
  "America/Anchorage",
  "Etc/GMT+8",
  "Etc/GMT+7",
  "Etc/GMT+6",
  "Etc/GMT+5",
  "Etc/GMT+4",
  "America/St_Johns",
  "Etc/GMT+3",
  "Etc/GMT+2",
  "Etc/GMT+1",
  "UTC",
  "Etc/GMT-1",
  "Etc/GMT-2",
  "Etc/GMT-3",
  "Asia/Tehran",
  "Etc/GMT-4",
  "Asia/Kabul",
  "Etc/GMT-5",
  "Asia/Kolkata",
  "Asia/Kathmandu",
  "Etc/GMT-6",
  "Asia/Yangon",
  "Etc/GMT-7",
  "Etc/GMT-8",
  "Australia/Eucla",
  "Etc/GMT-9",
  "Australia/Darwin",
  "Etc/GMT-10",
  "Australia/Lord_Howe",
  "Etc/GMT-11",
  "Etc/GMT-12",
  "Pacific/Chatham",
  "Pacific/Tongatapu",
  "Pacific/Kiritimati",
] as const;

function timezoneOffsetLabel(offsetHours: number) {
  const totalMinutes = Math.round(offsetHours * 60);
  const absoluteMinutes = Math.abs(totalMinutes);
  const sign = totalMinutes < 0 ? "-" : "+";
  return `${sign}${String(Math.floor(absoluteMinutes / 60)).padStart(2, "0")}:${String(absoluteMinutes % 60).padStart(2, "0")}`;
}
const AspectsTab = dynamic(() => import("@/components/dashboard-tabs/aspects-tab"), {
  loading: () => <CelestiaLoader label="Mapping Drishti & Aspects…" sublabel="Preparing planetary aspect analysis…" tone="dashboard" />,
});
const AshtakavargaTab = dynamic(() => import("@/components/dashboard-tabs/ashtakavarga-tab"), {
  loading: () => <CelestiaLoader label="Calculating Ashtakavarga…" sublabel="Loading bindu tables and strengths…" tone="dashboard" />,
});
const EssentialDignitiesCard = dynamic(() => import("@/components/dashboard-tabs/essential-dignities-card"));
const MyDashboard = dynamic(() => import("@/components/dashboard-tabs/my-dashboard"));
const AshtakavargaKundli = dynamic(() => import("@/components/dashboard-tabs/ashtakavarga-kundli"));
const AshtakavargaAdvanced = dynamic(() => import("@/components/dashboard-tabs/ashtakavarga-advanced"));
const StrengthAnalysisTab = dynamic(() => import("@/components/dashboard-tabs/strength-analysis-tab"), {
  loading: () => <CelestiaLoader label="Calculating planetary strength…" sublabel="Preparing Shadbala and Bhavabala tables…" tone="dashboard" />,
});
const PredictionTab = dynamic(() => import("@/components/dashboard-tabs/prediction-tab"), {
  loading: () => <CelestiaLoader label="Preparing Prediction…" sublabel="Loading chart indicators…" tone="dashboard" />,
});
const GrahaYuddhaTab = dynamic(() => import("@/components/dashboard-tabs/core-extras").then((m) => m.GrahaYuddhaTab));
const SphutaTab = dynamic(() => import("@/components/dashboard-tabs/core-extras").then((m) => m.SphutaTab));
const TropicalPlanetTable = dynamic(() => import("@/components/dashboard-tabs/fixed-stars").then((m) => m.TropicalPlanetTable));
const SarvatobhadraTab = dynamic(() => import("@/components/dashboard-tabs/core-extras").then((m) => m.SarvatobhadraTab));
const TransitCalendarTab = dynamic(() => import("@/components/dashboard-tabs/transit-calendar-tab"), {
  loading: () => <CelestiaLoader label="Loading Transit Calendar…" sublabel="Preparing planetary transit windows…" tone="calendar" />,
});
const MidpointsTab = dynamic(() => import("@/components/dashboard-tabs/midpoints-tab"), {
  loading: () => <CelestiaLoader label="Computing Midpoints…" sublabel="Mapping midpoint activations…" tone="dashboard" />,
});
const NadiBtrTab = dynamic(() => import("@/src/components/nadi/NadiBtrTab"), {
  loading: () => <CelestiaLoader label="Preparing Nadi & BTR…" sublabel="Loading Kunda Lagna and Nadi tools…" tone="dashboard" />,
});
const SolarArcTab = dynamic(() => import("@/components/dashboard-tabs/solar-arc-tab"), { ssr: false });
const ShodashvargaTab = dynamic(() => import("@/components/dashboard-tabs/shodashvarga-tab"), {
  loading: () => <CelestiaLoader label="Preparing Vargas…" sublabel="Loading the divisional chart views…" tone="dashboard" />,
});
const CarterCuspsPanel = dynamic(() => import("@/components/dashboard-tabs/carter-cusps-panel"), {
  loading: () => <CelestiaLoader label="Preparing Carter Cusps…" sublabel="Loading house cusp analysis…" compact tone="dashboard" />,
});
const JaiminiDashboard = dynamic(() => import("@/src/components/jaimini/JaiminiDashboard"), {
  loading: () => <CelestiaLoader label="Computing Jaimini Karakas…" sublabel="Preparing Chara Dasha analysis…" tone="dashboard" />,
});
const RetainedTab = memo(
  function RetainedTab({ active, retained, children }: { active: boolean; retained: boolean; children: ReactNode }) {
    return <div hidden={!active}>{retained && <TabErrorBoundary>{children}</TabErrorBoundary>}</div>;
  },
  (previous, next) => !next.active && previous.active === next.active && previous.retained === next.retained,
);

const DIVISIONAL_CHARTS = {
  2: { name: "Hora", significance: "Wealth & Sustenance" },
  3: { name: "Drekkana", significance: "Siblings & Courage" },
  4: { name: "Chaturthamsha", significance: "Fortune, Real Estate & Comforts" },
  5: { name: "Panchamsha", significance: "Power & Authority" },
  6: { name: "Shashthamsha", significance: "Health & Enmities" },
  7: { name: "Saptamsha", significance: "Children & Progeny" },
  8: { name: "Ashtamsha", significance: "Unexpected Troubles & Longevity" },
  9: { name: "Navamsha", significance: "Marriage, Partnerships & Inner Self" },
  10: { name: "Dashamsha", significance: "Career, Profession & Status" },
  11: { name: "Rudramsha", significance: "Triumphs & Spiritual Battles" },
  12: { name: "Dwadashamsha", significance: "Parents & Ancestry" },
  16: { name: "Shodashamsha", significance: "Vehicles & Luxuries" },
  20: { name: "Vimshamsha", significance: "Spiritual Progress & Devotion" },
  24: { name: "Chaturvimshamsha", significance: "Education, Learning & Intellect" },
  27: { name: "Saptavimshamsha", significance: "Strengths & Weaknesses" },
  30: { name: "Trimshamsha", significance: "Misfortunes, Diseases & Hidden Enemies" },
  40: { name: "Khavedamsha", significance: "Auspicious/Inauspicious Effects" },
  45: { name: "Akshavedamsha", significance: "Paternal/Maternal Legacy" },
  60: { name: "Shashtiamsha", significance: "Past Life Karma" },
} as const;
type ChartOption = {
  id: string;
  label: string;
  description: string;
  group: "Primary" | "Divisional" | "Higher";
};

const KPAstrology = dynamic(() => import("@/components/kp/KpTab"), {
  loading: () => (
    <CelestiaLoader label="Computing KP Sub-Lords…" sublabel="Preparing Krishnamurti chart analysis…" tone="dashboard" />
  ),
});
const AUXILIARY_CHARTS: ChartOption[] = [
  { id: "D1", label: "D1 · Rashi", description: "Primary Birth Chart", group: "Primary" },
  { id: "BHAVA", label: "Bhava Chalit", description: "House Positions (Sripati/Placidus)", group: "Primary" },
  { id: "D2", label: "D2 · Hora", description: "Wealth & Sustenance", group: "Divisional" },
  { id: "D3", label: "D3 · Drekkana", description: "Siblings & Courage", group: "Divisional" },
  { id: "D4", label: "D4 · Chaturthamsha", description: "Fortune, Real Estate & Comforts", group: "Divisional" },
  { id: "D5", label: "D5 · Panchamsha", description: "Power & Authority", group: "Divisional" },
  { id: "D6", label: "D6 · Shashthamsha", description: "Health & Enmities", group: "Divisional" },
  { id: "D7", label: "D7 · Saptamsha", description: "Children & Progeny", group: "Divisional" },
  { id: "D8", label: "D8 · Ashtamsha", description: "Unexpected Troubles & Longevity", group: "Divisional" },
  { id: "D9", label: "D9 · Navamsha", description: "Marriage, Partnerships & Inner Self", group: "Divisional" },
  { id: "D10", label: "D10 · Dashamsha", description: "Career, Profession & Status", group: "Divisional" },
  { id: "D11", label: "D11 · Rudramsha", description: "Triumphs & Spiritual Battles", group: "Divisional" },
  { id: "D12", label: "D12 · Dwadashamsha", description: "Parents & Ancestry", group: "Divisional" },
  { id: "D16", label: "D16 · Shodashamsha", description: "Vehicles & Luxuries", group: "Divisional" },
  { id: "D20", label: "D20 · Vimshamsha", description: "Spiritual Progress & Devotion", group: "Divisional" },
  { id: "D24", label: "D24 · Chaturvimshamsha", description: "Education, Learning & Intellect", group: "Divisional" },
  { id: "D27", label: "D27 · Saptavimshamsha", description: "Strengths & Weaknesses", group: "Divisional" },
  { id: "D30", label: "D30 · Trimshamsha", description: "Misfortunes, Diseases & Hidden Enemies", group: "Divisional" },
  { id: "D40", label: "D40 · Khavedamsha", description: "Auspicious & Inauspicious Effects", group: "Divisional" },
  { id: "D45", label: "D45 · Akshavedamsha", description: "Paternal & Maternal Legacy", group: "Divisional" },
  { id: "D60", label: "D60 · Shashtiamsha", description: "Past Life Karma", group: "Divisional" },
  ...OTHER_VARGA_KEYS.filter((key) => !["D5", "D6", "D8", "D11"].includes(key)).map((key) => {
    const definition = vargaDefinition(key)!;
    return { id: key, label: definition.label, description: definition.description, group: "Higher" as const };
  }),
];
const SHODASHVARGA_IDS = new Set(["D1", "D2", "D3", "D4", "D7", "D9", "D10", "D12", "D16", "D20", "D24", "D27", "D30", "D40", "D45", "D60"]);
const SHODASHVARGA_CHARTS = AUXILIARY_CHARTS.filter((chart) => SHODASHVARGA_IDS.has(chart.id));
type AuxiliaryType = "divisional" | "transit" | "solar" | "tajika" | "progressions";
type DashaSystem = "vimshottari" | "chara" | "ashtottari" | "yogini" | "kalachakra";
type DashaSeed = "moon" | "ascendant" | "sun" | "ascendant-lord";
type DashaLagnaMode = "natural" | "maha-lord" | "antar-lord";
type DashboardTab = "core" | "my" | "nadi" | "kp" | "jaimini" | "dasha" | "aspects" | "midpoints" | "ashtakavarga" | "medical" | "transit-calendar" | "jamakkol" | "vedic-horary" | "vargas" | "yuddha" | "sphuta" | "sbc" | "solar-arc";
type DashboardNavigationRequest = { tab: string; id: number };

// All existing astrology views remain available; strength modules are now grouped with Ashtakavarga.
const STRENGTH_SUBTABS = [
  ["ashtakavarga", "Ashtakavarga"], ["shadbala", "Shadbala"], ["vimshopaka", "Vimshopaka"], ["bhavabala", "Bhava bala"],
  ["dignities", "Essential dignities"], ["yogas", "Yogas"], ["upagrahas", "Upagrahas"],
] as const;
type StrengthSubtab = (typeof STRENGTH_SUBTABS)[number][0];

const DASHBOARD_TABS: Array<{ id: DashboardTab; label: string }> = [
  { id: "core", label: "Core Dashboard" },
  { id: "dasha", label: "Dasha Systems" },
  { id: "vargas", label: "Vargas" },
  { id: "ashtakavarga", label: "Ashtakavarga & Strength" },
  { id: "transit-calendar", label: "Transit Calendar" },
  { id: "aspects", label: "Drishti & Aspects" },
  { id: "medical", label: "Prediction" },
  { id: "kp", label: "KP Astrology" },
  { id: "jaimini", label: "Jaimini" },
  { id: "nadi", label: "Nadi & BTR" },
  { id: "vedic-horary", label: "Vedic Horary (Prashna)" },
  { id: "sphuta", label: "Sphutas" },
  { id: "sbc", label: "Sarvatobhadra" },
  { id: "yuddha", label: "Graha Yuddha" },
  { id: "midpoints", label: "Midpoints" },
  { id: "solar-arc", label: "Progression (Solar Arc)" },
];
const PRIMARY_DASHBOARD_TAB_IDS = new Set<DashboardTab>([
  "core", "dasha", "vargas", "ashtakavarga", "transit-calendar", "kp", "jaimini",
]);
const PRIMARY_DASHBOARD_TABS = DASHBOARD_TABS.filter(({ id }) => PRIMARY_DASHBOARD_TAB_IDS.has(id));
const ADVANCED_ANALYSIS_GROUPS: Array<{
  title: string;
  tabs: Array<{ id: DashboardTab; subtitle: string }>;
}> = [
  {
    title: "Deep Chart & Karmic Analysis",
    tabs: [
      { id: "aspects", subtitle: "Planetary & Rashi aspects" },
      { id: "medical", subtitle: "Synthesis & transit triggers" },
      { id: "sphuta", subtitle: "Special mathematical points & Bhrigu Bindu" },
      { id: "yuddha", subtitle: "Planetary war analysis" },
      { id: "midpoints", subtitle: "Harmonics & midpoint trees" },
    ],
  },
  {
    title: "Timing, Prashna & Chakras",
    tabs: [
      { id: "nadi", subtitle: "Nadi links & rectification tools" },
      { id: "vedic-horary", subtitle: "Prashna chart analysis" },
      { id: "sbc", subtitle: "SBC chakra & vedha grid" },
      { id: "solar-arc", subtitle: "Solar arc progressions" },
    ],
  },
];
const midpointReportCache = new Map<string, ReturnType<typeof createMidpointReport>>();

function transitChartHouses({
  planets,
  ascendant,
  varga,
  referenceHouse,
  referencePosition,
  style,
  houseBasedPlacement = false,
  houseCusps,
  preferences,
}: {
  planets: PlanetPosition[] | undefined;
  ascendant: PlanetPosition | null | undefined;
  varga: VargaKey | number;
  referenceHouse: number;
  referencePosition?: PlanetPosition;
  style: ChartStyle;
  houseBasedPlacement?: boolean;
  houseCusps: EphemerisResponse["houseCusps"];
  preferences: ViewPreferences;
}) {
  if (!planets?.length || !ascendant) return [];

  const isRashiVarga = varga === 1 || varga === "D1";
  const hasTwelveCusps = houseCusps.length === 12
    && houseCusps.every(({ longitude }) => Number.isFinite(longitude));
  const bhavaPlacement = isRashiVarga && hasTwelveCusps && (
    houseBasedPlacement || style === "bhava" || (style === "diamond" && preferences.showBhavaCusps)
  );
  const ascendantSign = normalizeSign(getVargaSign(referencePosition ?? ascendant, varga) + referenceHouse - 1);
  const sourceBodies = planets
    .filter((planet) => chartPlanetVisible(planet, preferences))
    .map((planet) => ({
      ...planet,
      signIndex: getVargaSign(planet, varga),
      wholeSignHouse: houseBasedPlacement && isRashiVarga
        ? normalizeSign(planet.house - referenceHouse) + 1
        : getSignHouse(getVargaSign(planet, varga), ascendantSign),
      retrograde: planet.motion === "R",
    }));

  return buildChartViewModel(
    sourceBodies,
    houseCusps.map(({ longitude }) => longitude),
    bhavaPlacement ? "bhava" : "rasi",
  ).bodies.map(({ house }) => house);
}

function dashboardTabFromLocation(): DashboardTab {
  // Clean URLs first (/kp-astrology, /jaimini …), then the older ?tab= links.
  const pathTab = Object.entries(DASHBOARD_PATHS).find(([, path]) => path === window.location.pathname.replace(/\/$/, ""))?.[0];
  const params = new URLSearchParams(window.location.search);
  if (pathTab && !params.get("tab")) return pathTab as DashboardTab;
  const rawValue = params.get("tab");
  if (rawValue === "16-kundlis" || rawValue === "shodashvarga") {
    params.set("tab", "vargas");
    window.history.replaceState(window.history.state, "", `${window.location.pathname}?${params.toString()}${window.location.hash}`);
  }
  const value = params.get("tab");
  return value === "jamakkol" || value === "my" || DASHBOARD_TABS.some(({ id }) => id === value) ? value as DashboardTab : "core";
}

function retainRecentTabs(visited: Set<DashboardTab>, selected: DashboardTab) {
  const recentSecondary = [...visited].filter((tab) => tab !== "core" && tab !== selected);
  const next = new Set<DashboardTab>(["core"]);
  const retained = selected === "core" ? recentSecondary.slice(-2) : recentSecondary.slice(-1);
  for (const tab of retained) next.add(tab);
  if (selected !== "core") next.add(selected);
  return next;
}

function SecondaryTabSkeleton() {
  return (
    <CelestiaLoader label="Preparing astrology analysis…" sublabel="Loading the selected chart and calculations…" tone="dashboard" />
  );
}

const CONTROL_CLASS = "h-9 rounded-lg border border-input bg-card px-2.5 text-xs text-card-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40";
const PANEL_CLASS = "min-w-0 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-sm md:rounded-2xl md:border-stone-200/80 md:shadow-[0_1px_3px_rgba(15,23,42,0.04)]";
type CuspCalculator = typeof import("@/src/lib/chart/cusps");
type KpCuspResponse = { key: string; data?: EphemerisResponse; error?: string; loading: boolean };
type BhavaChartCalculation = {
  data: EphemerisResponse;
  ascendant: PlanetPosition;
  houseCusps: EphemerisResponse["houseCusps"];
  error: string | null;
  warning: string | null;
};

const CUSP_SYSTEMS = ["placidus", "kp", "sripati", "equal", "carter"] as const satisfies readonly CuspSystem[];
const CUSP_SYSTEM_LABELS: Record<CuspSystem, string> = {
  placidus: "Placidus",
  kp: "KP (Krishnamurti)",
  sripati: "Sripati",
  equal: "Equal",
  carter: "Carter",
};

function isCuspSystem(value: string | null): value is CuspSystem {
  return value !== null && CUSP_SYSTEMS.includes(value as CuspSystem);
}

async function readProfileApiResponse<T>(response: Response): Promise<T> {
  try {
    return await response.json() as T;
  } catch {
    const message = response.status >= 500
      ? "Saved charts are temporarily unavailable. Please try again."
      : `The saved charts service returned an invalid response (${response.status}).`;
    throw new Error(message);
  }
}

function parseProfileDraft(value: string): BirthProfile | null {
  const parsed: unknown = JSON.parse(value);
  if (typeof parsed !== "object" || parsed === null) return null;
  const draft = parsed as Record<string, unknown>;
  if (
    typeof draft.name !== "string"
    || (draft.sex !== "male" && draft.sex !== "female" && draft.sex !== "not-applicable")
    || typeof draft.date !== "string"
    || typeof draft.time !== "string"
    || typeof draft.lat !== "number"
    || typeof draft.lng !== "number"
    || typeof draft.timezone !== "string"
    || typeof draft.city !== "string"
    || typeof draft.notes !== "string"
    || getBirthDateTimeError(draft.date, draft.time)
  ) return null;

  return {
    id: typeof draft.id === "string" ? draft.id : "",
    name: draft.name,
    sex: draft.sex,
    date: draft.date,
    time: draft.time,
    lat: draft.lat,
    lng: draft.lng,
    timezone: draft.timezone,
    city: draft.city,
    notes: draft.notes,
  };
}

export function KundaliDashboard({
  navigationRequest,
  isSignedIn = false,
}: {
  navigationRequest?: DashboardNavigationRequest | null;
  isSignedIn?: boolean;
}) {
  const { userId: clerkUserId } = useOptionalAuth();
  const profile = useKundaliStore((state) => state.profile);
  const [locationMode, setLocationMode] = useState<"city" | "coords">("city");
  const [coordinateDraft, setCoordinateDraft] = useState(() => ({
    latitude: String(profile.lat),
    longitude: String(profile.lng),
    timezone: profile.timezone,
  }));
  const chartStyle = useKundaliStore((state) => state.chartStyle);
  const houseSystem = useKundaliStore((state) => state.houseSystem);
  const carterZodiac = useKundaliStore((state) => state.carterZodiac);
  const [strengthSubtab, setStrengthSubtab] = useState<StrengthSubtab>("ashtakavarga");
  const midpointPreferences = useKundaliStore((state) => state.midpointPreferences);
  const varga = useKundaliStore((state) => state.varga);
  const decimalDegrees = useKundaliStore((state) => state.decimalDegrees);
  const [chartSettingsOpen, setChartSettingsOpen] = useState(false);
  const [chartAsteroidKeys, setChartAsteroidKeys] = useState<string[]>([]);
  const availablePointKeys = useAvailablePointKeys(chartSettingsOpen || chartAsteroidKeys.length > 0);
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("celestia-chart-asteroids");
      if (saved) setChartAsteroidKeys(saved.split(",").filter((key) => POINT_CATALOG.some((point) => point.key === key)));
    } catch { /* storage unavailable */ }
  }, []);
  const updateChartAsteroids = (keys: string[]) => {
    setChartAsteroidKeys(keys);
    try { window.localStorage.setItem("celestia-chart-asteroids", keys.join(",")); } catch { /* storage unavailable */ }
  };
  const nodeType = useKundaliStore((state) => state.nodeType);
  const ayanamsa = useKundaliStore((state) => state.ayanamsa);
  const zodiacMode = useKundaliStore((state) => state.zodiacMode);
  const customAyanamsaDegrees = useKundaliStore((state) => state.customAyanamsaDegrees);
  const language = useKundaliStore((state) => state.language);
  const viewPreferences = useKundaliStore((state) => state.viewPreferences);
  const setHoveredPlanet = useKundaliStore((state) => state.setHoveredPlanet);
  const setProfile = useKundaliStore((state) => state.setProfile);
  const commitProfileName = useCallback((name: string) => setProfile({ name }), [setProfile]);
  const commitProfileNotes = useCallback((notes: string) => setProfile({ notes }), [setProfile]);
  const setChartStyle = useKundaliStore((state) => state.setChartStyle);
  const setHouseSystem = useKundaliStore((state) => state.setHouseSystem);
  const setCarterZodiac = useKundaliStore((state) => state.setCarterZodiac);
  const setMidpointPreferences = useKundaliStore((state) => state.setMidpointPreferences);
  const setVarga = useKundaliStore((state) => state.setVarga);
  const setDecimalDegrees = useKundaliStore((state) => state.setDecimalDegrees);
  const setNodeType = useKundaliStore((state) => state.setNodeType);
  const setChartSettings = useKundaliStore((state) => state.setChartSettings);
  const setViewPreference = useKundaliStore((state) => state.setViewPreference);
  const adjustTime = useKundaliStore((state) => state.adjustTime);
  const [data, setData] = useState<EphemerisResponse | null>(null);
  const [dashboardTab, setDashboardTab] = useState<DashboardTab>("core");
  const [selectedDashboardTab, setSelectedDashboardTab] = useState<DashboardTab>("core");
  const [myDashboardEnabled, setMyDashboardEnabled] = useState(false);
  const [advancedMenuOpen, setAdvancedMenuOpen] = useState(false);
  const advancedMenuRef = useRef<HTMLDivElement>(null);
  const advancedMenuTriggerRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    try { setMyDashboardEnabled(window.localStorage.getItem("celestia-my-dashboard-enabled") === "1"); } catch { /* storage unavailable */ }
  }, []);
  const [visitedTabs, setVisitedTabs] = useState<Set<DashboardTab>>(() => new Set(["core"]));
  const [isTabTransitionPending, startTabTransition] = useTransition();
  const [submittedProfile, setSubmittedProfile] = useState<BirthProfile | null>(null);
  const [profileCollapsed, setProfileCollapsed] = useState(false);
  const [transitData, setTransitData] = useState<EphemerisResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [transitLoading, setTransitLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transitError, setTransitError] = useState<string | null>(null);
  const [referenceName, setReferenceName] = useState("Ascendant");
  const [cuspSystem, setCuspSystem] = useState<CuspSystem>("placidus");
  const [cuspCalculator, setCuspCalculator] = useState<CuspCalculator | null>(null);
  const [cuspModuleError, setCuspModuleError] = useState<string | null>(null);
  const [kpCuspResult, setKpCuspResult] = useState<KpCuspResponse | null>(null);
  const [auxiliaryReferenceName, setAuxiliaryReferenceName] = useState("Ascendant");
  const [overlayTransits, setOverlayTransits] = useState(false);
  const [transitRefreshKey, setTransitRefreshKey] = useState(0);
  const [chartMaximized, setChartMaximized] = useState<"primary" | "auxiliary" | null>(null);
  const closeChartSettings = useCallback(() => setChartSettingsOpen(false), []);
  const applyChartSettings = useCallback((settings: ChartSettings) => {
    setChartSettings({
      ...settings,
      ayanamsa: useKundaliStore.getState().ayanamsa,
    });
  }, [setChartSettings]);
  const [auxiliaryType, setAuxiliaryType] = useState<AuxiliaryType>("divisional");
  const [auxiliaryChartId, setAuxiliaryChartId] = useState(`D${varga}`);
  const [targetAge, setTargetAge] = useState(30);
  const [ageMode, setAgeMode] = useState<"completed" | "ongoing">("completed");
  const [nadiProgressions, setNadiProgressions] = useState(false);
  const [bhriguProgressions, setBhriguProgressions] = useState(false);
  const [dashaSystem, setDashaSystem] = useState<DashaSystem>("vimshottari");
  const [dashaSeed, setDashaSeed] = useState<DashaSeed>("moon");
  const [dashaLagnaMode, setDashaLagnaMode] = useState<DashaLagnaMode>("maha-lord");
  const [chartMode, setChartMode] = useState<"transit" | "birth">("transit");
  const [btrOffsetSeconds, setBtrOffsetSeconds] = useState(0);
  const [transitDate, setTransitDate] = useState(() => getCurrentBirthDateTime().date);
  const [transitTime, setTransitTime] = useState(() => getCurrentBirthDateTime().time);
  const [transitMode, setTransitMode] = useState<"current" | "specific">("current");
  const [savedProfileId, setSavedProfileId] = useState<string | null>(null);
  const previousSavedProfilesUserId = useRef<string | null>(null);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveDialogMode, setSaveDialogMode] = useState<"update" | "copy">("update");
  const [saveDialogName, setSaveDialogName] = useState("");
  const [saveDialogError, setSaveDialogError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const saveToastTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [profileActionError, setProfileActionError] = useState<string | null>(null);
  const [profileActionMessage, setProfileActionMessage] = useState<string | null>(null);
  const [placeSelectionInvalid, setPlaceSelectionInvalid] = useState(false);
  const [analysisPreferencesLoaded, setAnalysisPreferencesLoaded] = useState(false);
  const cuspCalculatorPromise = useRef<Promise<CuspCalculator> | null>(null);
  const initialProfileSubmitted = useRef(false);
  const immediateChartRequest = useRef(true);
  const openedSavedProfileId = useRef<string | null>(null);
  const jaiminiAutoloadKey = useRef<string | null>(null);

  useEffect(() => () => {
    if (saveToastTimeout.current) clearTimeout(saveToastTimeout.current);
  }, []);
  const chartSettings = useMemo<ChartSettings>(() => ({
    zodiacMode,
    ayanamsa,
    customAyanamsaDegrees,
    houseSystem,
    carterZodiac,
    language,
    viewPreferences,
  }), [zodiacMode, ayanamsa, customAyanamsaDegrees, houseSystem, carterZodiac, language, viewPreferences]);

  const profilePlace = useMemo<Place>(() => {
    if (
      profile.city === "Mumbai"
      && Math.abs(profile.lat - DEFAULT_PLACE.latitude) < 0.001
      && Math.abs(profile.lng - DEFAULT_PLACE.longitude) < 0.001
      && profile.timezone === DEFAULT_PLACE.timezone
    ) return DEFAULT_PLACE;
    return {
      name: profile.city || "Custom coordinates",
      country: "",
      latitude: profile.lat,
      longitude: profile.lng,
      timezone: profile.timezone,
      source: "custom",
    };
  }, [profile.city, profile.lat, profile.lng, profile.timezone]);

  const latitude = coordinateDraft.latitude.trim() ? Number(coordinateDraft.latitude) : Number.NaN;
  const longitude = coordinateDraft.longitude.trim() ? Number(coordinateDraft.longitude) : Number.NaN;
  const coordinatesValid = Number.isFinite(latitude) && latitude >= -90 && latitude <= 90
    && Number.isFinite(longitude) && longitude >= -180 && longitude <= 180;
  const activeProfile = locationMode === "coords"
    ? { ...profile, city: "Custom coordinates", lat: latitude, lng: longitude, timezone: coordinateDraft.timezone }
    : profile;
  const timezoneOffsetFallback = useMemo(getCurrentBirthDateTime, []);
  const timezoneOffsetOptions = useMemo(() => {
    const zonesByOffset = new Map<number, string>();
    const date = profile.date || timezoneOffsetFallback.date;
    const time = profile.time || timezoneOffsetFallback.time;
    for (const timezone of [profile.timezone, ...TIMEZONE_OFFSET_ZONES]) {
      const offsetMinutes = Math.round(getTimezoneOffsetHours(date, time, timezone) * 60);
      if (!zonesByOffset.has(offsetMinutes)) zonesByOffset.set(offsetMinutes, timezone);
    }
    return [...zonesByOffset.entries()]
      .sort(([left], [right]) => left - right)
      .map(([offsetMinutes, timezone]) => ({
        timezone,
        label: timezoneOffsetLabel(offsetMinutes / 60),
      }));
  }, [profile.date, profile.time, profile.timezone, timezoneOffsetFallback]);

  const handlePlaceChange = useCallback((place: Place) => {
    setProfile({
      city: formatPlaceLabel(place),
      lat: place.latitude,
      lng: place.longitude,
      timezone: place.timezone,
    });
    setPlaceSelectionInvalid(false);
    setProfileActionError(null);
  }, [setProfile]);

  const switchLocationMode = (nextMode: "city" | "coords") => {
    if (nextMode === "coords" && locationMode === "city") {
      setCoordinateDraft({
        latitude: String(profile.lat),
        longitude: String(profile.lng),
        timezone: profile.timezone,
      });
    }
    setLocationMode(nextMode);
  };

  const loadCuspCalculator = useCallback(async () => {
    if (!cuspCalculatorPromise.current) cuspCalculatorPromise.current = import("@/src/lib/chart/cusps");
    try {
      const calculator = await cuspCalculatorPromise.current;
      setCuspCalculator(calculator);
      setCuspModuleError(null);
    } catch (caught) {
      console.error("[kundali] Unable to load Bhava Cusps calculations.", caught);
      cuspCalculatorPromise.current = null;
      setCuspModuleError("Bhava Cusps calculations could not be loaded. Refresh the page and try again.");
    }
  }, []);

  const replaceChartUrl = useCallback((style: ChartStyle, system: CuspSystem) => {
    const url = new URL(window.location.href);
    if (style === "bhava") {
      url.searchParams.set("chart", "bhava");
      url.searchParams.set("cusps", system);
    } else {
      url.searchParams.delete("chart");
      url.searchParams.delete("cusps");
    }
    window.history.replaceState(null, "", url);
  }, []);

  const handleChartStyleChange = useCallback((nextStyle: ChartStyle) => {
    setChartStyle(nextStyle);
    if (nextStyle === "bhava") {
      setReferenceName("Ascendant");
      void loadCuspCalculator();
    }
    replaceChartUrl(nextStyle, cuspSystem);
  }, [cuspSystem, loadCuspCalculator, replaceChartUrl, setChartStyle]);

  const handleCuspSystemChange = useCallback((nextSystem: CuspSystem) => {
    setCuspSystem(nextSystem);
    // Carter cusps in the sidereal zodiac default to Nirayana Method A.
    if (nextSystem === "carter") setCarterZodiac("nirayanaA");
    replaceChartUrl(chartStyle, nextSystem);
  }, [chartStyle, replaceChartUrl, setCarterZodiac]);

  useEffect(() => {
    const state = useKundaliStore.getState();
    const saved = readAnalysisPreferences({
      houseSystem: state.houseSystem,
      carterZodiac: state.carterZodiac,
      chartStyle: state.chartStyle,
      cuspSystem: "placidus",
      midpointPreferences: state.midpointPreferences,
      showArudhaPadas: state.viewPreferences.showArudhaPadas,
      arudhaPadaMode: state.viewPreferences.arudhaPadaMode,
    });
    if (saved) {
      setHouseSystem(saved.houseSystem);
      setCarterZodiac(saved.carterZodiac);
      setChartStyle(saved.chartStyle);
      setCuspSystem(saved.cuspSystem);
      setMidpointPreferences(saved.midpointPreferences);
      setViewPreference("showArudhaPadas", saved.showArudhaPadas);
      setViewPreference("arudhaPadaMode", saved.arudhaPadaMode);
    }
    setAnalysisPreferencesLoaded(true);
  }, [setChartStyle, setHouseSystem, setCarterZodiac, setMidpointPreferences, setViewPreference]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("chart") !== "bhava") return;
    setChartStyle("bhava");
    const requestedSystem = params.get("cusps");
    if (isCuspSystem(requestedSystem)) setCuspSystem(requestedSystem);
    setReferenceName("Ascendant");
    void loadCuspCalculator();
  }, [loadCuspCalculator, setChartStyle]);

  useEffect(() => {
    if (!analysisPreferencesLoaded) return;
    writeAnalysisPreferences({
      houseSystem,
      carterZodiac,
      chartStyle,
      cuspSystem,
      midpointPreferences,
      showArudhaPadas: viewPreferences.showArudhaPadas,
      arudhaPadaMode: viewPreferences.arudhaPadaMode,
    });
  }, [analysisPreferencesLoaded, houseSystem, carterZodiac, chartStyle, cuspSystem, midpointPreferences, viewPreferences.showArudhaPadas, viewPreferences.arudhaPadaMode]);

  useEffect(() => {
    if (chartStyle === "bhava") void loadCuspCalculator();
  }, [chartStyle, loadCuspCalculator]);

  useEffect(() => {
    const syncTab = () => {
      const nextTab = dashboardTabFromLocation();
      setSelectedDashboardTab(nextTab);
      setVisitedTabs((visited) => retainRecentTabs(visited, nextTab));
      startTabTransition(() => setDashboardTab(nextTab));
    };
    syncTab();
    window.addEventListener("popstate", syncTab);
    return () => window.removeEventListener("popstate", syncTab);
  }, []);

  useEffect(() => {
    if (!advancedMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!advancedMenuRef.current?.contains(event.target as Node)) setAdvancedMenuOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setAdvancedMenuOpen(false);
        advancedMenuTriggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [advancedMenuOpen]);
  useEffect(() => {
    if (!navigationRequest) return;
    const requested = navigationRequest.tab as DashboardTab;
    setSelectedDashboardTab(requested);
    setVisitedTabs((visited) => retainRecentTabs(visited, requested));
    startTabTransition(() => setDashboardTab(requested));
  }, [navigationRequest]);

  useEffect(() => {
    const defaults = getBirthDateTimeDefaults(profile);
    if (defaults) setProfile(defaults);
  }, [profile.date, profile.time, setProfile]);

  useEffect(() => {
    const chartId = new URLSearchParams(window.location.search).get("chartId");
    if (!chartId || !clerkUserId || openedSavedProfileId.current === chartId) return;

    let isMounted = true;
    const openSavedProfile = async () => {
      let savedProfile = consumeSelectedSavedProfileHandoff(clerkUserId, chartId)
        ?? getCachedSavedProfiles(clerkUserId)?.find(({ id }) => id === chartId)
        ?? null;

      if (!savedProfile) {
        savedProfile = await fetchSavedProfile(clerkUserId, chartId);
      }
      if (!isMounted) return;
      if (!savedProfile) {
        setProfileActionError("That chart is no longer in your saved library. Choose another chart and try again.");
        return;
      }

      openedSavedProfileId.current = chartId;
      const birthProfile: BirthProfile = {
        id: savedProfile.id,
        name: savedProfile.chartName || savedProfile.fullName,
        sex: savedProfile.sex,
        date: savedProfile.dateOfBirth,
        time: savedProfile.timeOfBirth,
        lat: savedProfile.latitude,
        lng: savedProfile.longitude,
        timezone: savedProfile.timezone,
        city: savedProfile.city ?? "",
        notes: savedProfile.notes,
      };

      setProfile(birthProfile);
      setBtrOffsetSeconds(0);
      setSavedProfileId(savedProfile.id);
      initialProfileSubmitted.current = true;
      immediateChartRequest.current = true;
      setSubmittedProfile({ ...birthProfile, name: birthProfile.name.trim() || "Birth chart" });
      setProfileCollapsed(true);
      setChartMode("birth");
      setProfileActionError(null);
      setProfileActionMessage(`Loaded ${birthProfile.name || "saved chart"}. Choose Update chart to save changes.`);

      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.delete("chartId");
      window.history.replaceState(
        window.history.state,
        "",
        `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`,
      );
    };

    void openSavedProfile().catch((requestError: unknown) => {
      if (isMounted) {
        setProfileActionError(
          requestError instanceof Error ? requestError.message : "The saved chart could not be opened.",
        );
      }
    });

    return () => {
      isMounted = false;
    };
  }, [clerkUserId, setProfile]);

  useEffect(() => {
    let draft: BirthProfile | null = null;
    try {
      const value = window.sessionStorage.getItem(PROFILE_DRAFT_STORAGE_KEY);
      if (!value) return;
      draft = parseProfileDraft(value);
      if (!draft) throw new Error("Saved chart details are invalid.");
      window.sessionStorage.removeItem(PROFILE_DRAFT_STORAGE_KEY);
    } catch {
      setProfileActionError("Your chart details could not be restored. Please re-enter them before saving.");
      return;
    }

    setProfile(draft);
    setBtrOffsetSeconds(0);
    setSavedProfileId(draft.id || null);
    initialProfileSubmitted.current = true;
    immediateChartRequest.current = true;
    setSubmittedProfile({ ...draft, name: draft.name.trim() || "Birth chart" });
    setProfileCollapsed(true);
    setChartMode("birth");
    setProfileActionMessage(draft.id
      ? `Loaded ${draft.name || "saved chart"}. Choose Update chart to save changes.`
      : "Your chart details were restored. Choose Save chart to add them to your account.");
  }, [setProfile]);

  useEffect(() => {
    if (initialProfileSubmitted.current || !profile.date || !profile.time || !profile.timezone) return;
    if (!Number.isFinite(profile.lat) || !Number.isFinite(profile.lng)) return;
    initialProfileSubmitted.current = true;
    const initialTransitProfile = {
      ...profile,
      name: "Current transit",
    };
    setProfile({ name: initialTransitProfile.name });
    setSubmittedProfile(initialTransitProfile);
    setChartMode("transit");
  }, [profile.date, profile.time, profile.lat, profile.lng, profile.timezone, profile.name, profile.sex, setProfile]);

  useEffect(() => {
    const previousUserId = previousSavedProfilesUserId.current;
    if (previousUserId && previousUserId !== clerkUserId) {
      clearCachedSavedProfiles(previousUserId);
      setProfileActionError(null);
    }
    previousSavedProfilesUserId.current = clerkUserId ?? null;
  }, [clerkUserId, isSignedIn]);

  useEffect(() => {
    if (!submittedProfile?.date || !submittedProfile.time) {
      setData(null);
      setError(null);
      setLoading(false);
      return;
    }

    let isMounted = true;
    setLoading(true);
    setError(null);
    const requestDelay = immediateChartRequest.current ? 0 : 100;
    const timeout = window.setTimeout(async () => {
      immediateChartRequest.current = false;
      try {
        const input = {
          date: submittedProfile.date,
          time: submittedProfile.time,
          lat: submittedProfile.lat,
          lng: submittedProfile.lng,
          timezone: submittedProfile.timezone,
          ayanamsa,
          zodiacMode,
          customAyanamsaDegrees,
          nodeType,
          houseSystem,
          dashaSeed: "moon" as const,
          avasthaConfig: readSavedAstrologyConfig()?.avastha,
          ...(auxiliaryType === "solar" || auxiliaryType === "tajika" ? { targetAge, ageMode } : {}),
        };
        const chartName = submittedProfile.name.trim();
        const nameFirstLetter = chartName && chartName !== "Current transit"
          ? Array.from(chartName)[0]
          : undefined;
        const result = await fetchEphemeris({
          ...input,
          ...(nameFirstLetter ? { nameFirstLetter, gender: submittedProfile.sex } : {}),
        });
        if (!isMounted) return;
        setData(result);
      } catch (requestError) {
        if (!isMounted) return;
        setError(requestError instanceof Error ? requestError.message : "Unable to calculate this chart.");
      } finally {
        if (isMounted) setLoading(false);
      }
    }, requestDelay);
    return () => {
      isMounted = false;
      window.clearTimeout(timeout);
    };
  }, [submittedProfile, ayanamsa, zodiacMode, customAyanamsaDegrees, nodeType, houseSystem, auxiliaryType, targetAge, ageMode]);

  useEffect(() => {
    let isMounted = true;
    const shouldFetchTransit = chartMode === "transit" || overlayTransits || dashboardTab === "transit-calendar";
    if (!shouldFetchTransit) {
      setTransitLoading(false);
      return () => {
        isMounted = false;
      };
    }

    setTransitLoading(true);
    setTransitError(null);
    const selectedTransit = transitMode === "specific"
      ? { date: transitDate, time: transitTime }
      : submittedProfile?.name === "Current transit"
        ? { date: submittedProfile.date, time: submittedProfile.time }
        : getCurrentBirthDateTime();
    const sharedRequestOptions = {
      lat: profile.lat,
      lng: profile.lng,
      timezone: profile.timezone,
      ayanamsa,
      zodiacMode,
      customAyanamsaDegrees,
      nodeType,
      houseSystem,
      dashaSeed: "moon" as const,
      avasthaConfig: readSavedAstrologyConfig()?.avastha,
    };
    const submittedName = submittedProfile?.name.trim() ?? "";
    const nameFirstLetter = submittedName && submittedName !== "Current transit"
      ? Array.from(submittedName)[0]
      : undefined;
    const sameSubmittedMoment = submittedProfile
      && createEphemerisUrl({
        ...sharedRequestOptions,
        date: selectedTransit.date,
        time: selectedTransit.time,
      }) === createEphemerisUrl({
        ...sharedRequestOptions,
        date: submittedProfile.date,
        time: submittedProfile.time,
      });
    const transitInput = {
      ...sharedRequestOptions,
      date: selectedTransit.date,
      time: selectedTransit.time,
      ...(sameSubmittedMoment && nameFirstLetter
        ? { nameFirstLetter, gender: submittedProfile.sex }
        : {}),
    };
    const birthInput = submittedProfile ? {
      ...sharedRequestOptions,
      date: submittedProfile.date,
      time: submittedProfile.time,
      ...(auxiliaryType === "solar" || auxiliaryType === "tajika" ? { targetAge, ageMode } : {}),
      ...(nameFirstLetter ? { nameFirstLetter, gender: submittedProfile.sex } : {}),
    } : null;
    const sharesBirthRequest = birthInput
      ? createEphemerisUrl(birthInput) === createEphemerisUrl(transitInput)
      : false;
    if (sharesBirthRequest) {
      if (data && createEphemerisUrl(data.input) === createEphemerisUrl(transitInput)) {
        setTransitData(data);
        setTransitLoading(false);
        return () => {
          isMounted = false;
        };
      }
      if (loading) {
        return () => {
          isMounted = false;
        };
      }
    }

    const timeout = window.setTimeout(async () => {
      try {
        const result = await fetchEphemeris(transitInput);
        if (!isMounted) return;
        setTransitData(result);
      } catch (requestError) {
        if (!isMounted) return;
        setTransitError(requestError instanceof Error ? requestError.message : "Unable to calculate current transits.");
      } finally {
        if (isMounted) setTransitLoading(false);
      }
    }, 100);
    return () => {
      isMounted = false;
      window.clearTimeout(timeout);
    };
  }, [profile.lat, profile.lng, profile.timezone, submittedProfile, transitDate, transitTime, transitMode, ayanamsa, zodiacMode, customAyanamsaDegrees, nodeType, houseSystem, auxiliaryType, targetAge, ageMode, transitRefreshKey, chartMode, overlayTransits, dashboardTab, data, loading]);

  const handleTransitOverlayChange = useCallback((checked: boolean) => {
    setOverlayTransits(checked);
    if (checked) setTransitRefreshKey((key) => key + 1);
  }, []);
  const handleTransitModeChange = useCallback((value: "current" | "specific") => {
    setTransitMode(value);
    setTransitRefreshKey((key) => key + 1);
  }, []);
  const calculateBirthChart = () => {
    const dateTimeError = getBirthDateTimeError(activeProfile.date, activeProfile.time);
    if (dateTimeError) {
      setError(dateTimeError);
      return;
    }
    if (locationMode === "coords" && !coordinatesValid) {
      setError("Enter a latitude from −90 to 90 and longitude from −180 to 180.");
      return;
    }
    if (!activeProfile.date || !activeProfile.time || !Number.isFinite(activeProfile.lat) || !Number.isFinite(activeProfile.lng) || activeProfile.lat < -90 || activeProfile.lat > 90 || activeProfile.lng < -180 || activeProfile.lng > 180 || !activeProfile.timezone) {
      setError("Enter a valid birth date, time, and city before submitting.");
      return;
    }
    immediateChartRequest.current = true;
    if (locationMode === "coords") setProfile(activeProfile);
    setSubmittedProfile({ ...activeProfile, name: activeProfile.name.trim() || "Birth chart" });
    setBtrOffsetSeconds(0);
    setProfileCollapsed(true);
    setChartMode("birth");
    setError(null);
  };
  useEffect(() => {
    if (chartMode === "birth") {
      jaiminiAutoloadKey.current = null;
      return;
    }
    if (dashboardTab !== "jaimini") return;
    const key = JSON.stringify([profile.date, profile.time, profile.timezone, profile.lat, profile.lng, profile.name, profile.sex]);
    if (jaiminiAutoloadKey.current === key) return;
    jaiminiAutoloadKey.current = key;
    calculateBirthChart();
  }, [chartMode, dashboardTab, profile.date, profile.time, profile.timezone, profile.lat, profile.lng, profile.name, profile.sex, locationMode, coordinateDraft.latitude, coordinateDraft.longitude, coordinateDraft.timezone]);
  const submitBirthChart = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (locationMode === "city" && placeSelectionInvalid) {
      setError("Choose a birth place from the suggestions or apply its coordinates.");
      return;
    }
    calculateBirthChart();
  };
  const redirectToSignIn = () => {
    try {
      window.sessionStorage.setItem(
        PROFILE_DRAFT_STORAGE_KEY,
        JSON.stringify({ ...activeProfile, name: activeProfile.name === "Current transit" ? "" : activeProfile.name }),
      );
    } catch {
      setProfileActionError("Your browser couldn't keep this chart while you sign in. Copy your details and try again.");
      return;
    }
    window.location.assign(`/login?callbackUrl=${encodeURIComponent("/#kundali-charts")}`);
  };
  const saveProfile = async (targetId: string | null, chartName: string) => {
    setProfileActionError(null);
    setProfileActionMessage(null);
    setSaveDialogError(null);
    if (!activeProfile.date || !activeProfile.time || !activeProfile.timezone) {
      setSaveDialogError("Add a birth date and time before saving this chart.");
      return false;
    }
    if (locationMode === "coords" && !coordinatesValid) {
      setSaveDialogError("Enter a latitude from −90 to 90 and longitude from −180 to 180.");
      return false;
    }
    if (locationMode === "city" && placeSelectionInvalid) {
      setSaveDialogError("Choose a birth place from the suggestions or apply its coordinates before saving.");
      return false;
    }

    if (locationMode === "coords") setProfile(activeProfile);
    setSavingProfile(true);
    try {
      const response = await fetch("/api/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...activeProfile,
          name: chartName === "Current transit" ? "" : chartName,
          id: targetId,
        }),
      });
      if (response.status === 401) {
        redirectToSignIn();
        return false;
      }
      const result = await readProfileApiResponse<{ profile?: SavedProfile; error?: string }>(response);
      if (!response.ok || !result.profile) throw new Error(result.error ?? "Chart could not be saved.");
      if (previousSavedProfilesUserId.current !== clerkUserId) return false;
      const saved = result.profile;
      setSavedProfileId(saved.id);
      setBtrOffsetSeconds(0);
      if (clerkUserId) updateCachedSavedProfile(clerkUserId, saved);
      setSaveDialogName(saved.chartName || saved.fullName);
      setSaveToast(`${targetId ? "Updated" : "Saved"} "${saved.chartName || saved.fullName}"`);
      if (saveToastTimeout.current) clearTimeout(saveToastTimeout.current);
      saveToastTimeout.current = setTimeout(() => {
        setSaveToast(null);
      }, 2400);
      return true;
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "Chart could not be saved. Please try again.";
      setSaveDialogError(message);
      setProfileActionError(message);
      return false;
    } finally {
      setSavingProfile(false);
    }
  };
  const openSaveDialog = async () => {
    if (!isSignedIn) {
      redirectToSignIn();
      return;
    }

    setProfileActionError(null);
    setProfileActionMessage(null);
    setSaveDialogError(null);
    const enteredChartName = profile.name.trim() === "Current transit" ? "" : profile.name.trim();
    setSaveDialogMode("update");
    setSaveDialogName(enteredChartName);
    if (enteredChartName) {
      // Quick save; if it fails (e.g. the name is taken) open the dialog so the error and options are visible.
      if (await saveProfile(savedProfileId, enteredChartName)) setSaveDialogOpen(false);
      else setSaveDialogOpen(true);
      return;
    }
    setSaveDialogOpen(true);
  };
  const confirmSaveProfile = async (mode: "update" | "copy", chartName: string) => {
    const targetId = mode === "update" ? savedProfileId : null;
    if (await saveProfile(targetId, chartName)) setSaveDialogOpen(false);
  };
  const adjustBirthTime = (seconds: number) => {
    if (!profile.date || !profile.time) return;
    adjustTime(seconds);
    const adjustedProfile = useKundaliStore.getState().profile;
    const baseProfile = submittedProfile ?? profile;
    const name = baseProfile.name === "Current transit" ? "Birth chart" : baseProfile.name.trim() || "Birth chart";
    setProfile({ name });
    setSubmittedProfile({
      ...baseProfile,
      date: adjustedProfile.date,
      time: adjustedProfile.time,
      name,
    });
    setBtrOffsetSeconds((current) => current + seconds);
    setChartMode("birth");
  };
  const selectDashboardTab = (nextTab: DashboardTab) => {
    setSelectedDashboardTab(nextTab);
    setVisitedTabs((visited) => retainRecentTabs(visited, nextTab));
    const url = new URL(window.location.href);
    const cleanPath = DASHBOARD_PATHS[nextTab];
    url.searchParams.delete("tab");
    if (cleanPath) url.pathname = cleanPath;
    else { url.pathname = "/kundali"; url.searchParams.set("tab", nextTab); }
    window.history.pushState(null, "", `${url.pathname}${url.search}${url.hash}`);
    startTabTransition(() => setDashboardTab(nextTab));
  };

  const sourceDisplayData = chartMode === "transit" ? transitData : data;
  const carterCalculation = useMemo(() => {
    if (!sourceDisplayData || (houseSystem !== "carter" && houseSystem !== "equal")) return null;
    try {
      return { result: calculateCarterCusps(sourceDisplayData), error: null };
    } catch (calculationError) {
      return {
        result: null,
        error: calculationError instanceof Error ? calculationError.message : "The Carter calculation failed.",
      };
    }
  }, [sourceDisplayData, houseSystem]);
  const carterResult = carterCalculation?.result ?? null;
  const carterError = carterCalculation?.error ?? null;
  const displayData = useMemo(() => {
    if (!sourceDisplayData || (houseSystem !== "carter" && houseSystem !== "equal") || !carterResult) return sourceDisplayData;
    const cuspPositions = getCarterPlacementCusps(carterResult, carterZodiac, houseSystem);
    const cuspLongitudes = cuspPositions.map(({ longitude }) => longitude);
    const houseCusps = cuspPositions.map((position, index) => {
      const normalized = ((position.longitude % 360) + 360) % 360;
      const sign = Math.floor(normalized / 30);
      return {
        house: index + 1,
        longitude: normalized,
        sign,
        signName: CUSP_SIGNS[sign],
      };
    });
    const planets = placeInCarterHouses(sourceDisplayData.planets, cuspLongitudes);
    const points = placeInCarterHouses(sourceDisplayData.points, cuspLongitudes);
    return {
      ...sourceDisplayData,
      houseCusps,
      planets,
      points,
      bhavChalitPlanets: planets,
      bhavChalitPoints: points,
      houseCuspSystem: houseSystem === "carter" ? "Carter (Poli-Equatorial)" : "Equal (Asc + 30°)",
    };
  }, [sourceDisplayData, houseSystem, carterResult, carterZodiac]);
  const kpCuspRequestKey = sourceDisplayData
    ? JSON.stringify([sourceDisplayData.input, "krishnamurti", "kp"])
    : "";
  useEffect(() => {
    if (chartStyle !== "bhava" || cuspSystem !== "kp" || !sourceDisplayData) return;
    const key = kpCuspRequestKey;
    const controller = new AbortController();
    setKpCuspResult({ key, loading: true });
    void (async () => {
      try {
        const payload = await fetchEphemeris({
          ...sourceDisplayData.input,
          zodiacMode: "sidereal",
          ayanamsa: "krishnamurti",
          calculationMode: "kp",
          kp: true,
          houseSystem: "placidus",
        });
        if (!controller.signal.aborted) setKpCuspResult({ key, data: payload, loading: false });
      } catch (caught) {
        if (controller.signal.aborted) return;
        const message = caught instanceof Error ? caught.message : "KP cusps could not be calculated.";
        console.error("[kundali] KP cusp calculation failed.", caught);
        setKpCuspResult({ key, error: message, loading: false });
      }
    })();
    return () => controller.abort();
  }, [chartStyle, cuspSystem, kpCuspRequestKey, sourceDisplayData]);
  const kpCuspForChart = kpCuspResult?.key === kpCuspRequestKey ? kpCuspResult : null;
  const bhavaCalculation = useMemo<BhavaChartCalculation | null>(() => {
    if (chartStyle !== "bhava" || !cuspCalculator) return null;
    const cuspSource = cuspSystem === "kp" ? kpCuspForChart?.data : sourceDisplayData;
    if (!cuspSource) return null;
    try {
      const ayanamsaId = cuspSource.input.zodiacMode === "tropical" ? "tropical" : cuspSource.input.ayanamsa;
      // Real Carter (poli-equatorial) cusps — unequal houses. The helper defaults to "equal", so ask for "carter" explicitly.
      const carterCusps = cuspSystem === "carter"
        ? getCarterPlacementCusps(
          calculateCarterCusps(cuspSource),
          cuspSource.input.zodiacMode === "tropical" ? "sayana" : carterZodiac,
          "carter",
        ).map((cusp) => cusp.longitude)
        : undefined;
      const cuspLongitudes = cuspCalculator.getBhavaCusps(cuspSystem, {
        ascendantLongitude: cuspSource.ascendant.longitude,
        midheavenLongitude: cuspSource.mc.longitude,
        placidusCusps: cuspSource.houseCusps.map((cusp) => cusp.longitude),
        kpCusps: cuspSystem === "kp" ? cuspSource.houseCusps.map((cusp) => cusp.longitude) : undefined,
        carterCusps,
        latitude: cuspSource.input.lat,
        ayanamsaId,
      }, {
        id: ayanamsaId,
        degrees: cuspSource.ayanamsa.degrees,
      });
      const houseCusps = cuspLongitudes.map((longitude, index) => {
        const sign = Math.floor(normalizeDegrees(longitude) / 30);
        return { house: index + 1, longitude, sign, signName: CUSP_SIGNS[sign] };
      });
      const ascendant = cuspSystem === "carter"
        ? planetAtLongitude(cuspSource.ascendant, cuspLongitudes[0])
        : cuspSource.ascendant;
      const warning = Math.abs(cuspSource.input.lat) >= 66 && (cuspSystem === "placidus" || cuspSystem === "kp")
        ? `${CUSP_SYSTEM_LABELS[cuspSystem]} is undefined above 66° latitude; Equal cusps are shown instead.`
        : null;
      return { data: cuspSource, ascendant, houseCusps, error: null, warning };
    } catch (caught) {
      return {
        data: cuspSource,
        ascendant: cuspSource.ascendant,
        houseCusps: [],
        error: caught instanceof Error ? caught.message : `${CUSP_SYSTEM_LABELS[cuspSystem]} cusps could not be calculated.`,
        warning: null,
      };
    }
  }, [chartStyle, cuspCalculator, cuspSystem, kpCuspForChart, sourceDisplayData, carterZodiac]);
  const displayLoading = chartMode === "transit" ? transitLoading : loading;
  const displayError = chartMode === "transit" ? transitError : error;
  const primaryChartData = chartStyle === "bhava"
    ? bhavaCalculation?.error ? null : bhavaCalculation?.data ?? null
    : displayData;
  const primaryChartAscendant = chartStyle === "bhava"
    ? bhavaCalculation?.error ? null : bhavaCalculation?.ascendant ?? null
    : displayData?.ascendant ?? null;
  const primaryChartCusps = chartStyle === "bhava"
    ? bhavaCalculation?.error ? [] : bhavaCalculation?.houseCusps ?? []
    : displayData?.houseCusps ?? [];
  const primaryChartError = chartStyle === "bhava"
    ? bhavaCalculation?.error ?? cuspModuleError ?? (cuspSystem === "kp" ? kpCuspForChart?.error ?? null : null) ?? (!sourceDisplayData ? displayError : null)
    : displayError;
  const primaryChartLoading = chartStyle === "bhava"
    ? !primaryChartData && !primaryChartError
    : displayLoading;
  const primaryChartWarning = chartStyle === "bhava" ? bhavaCalculation?.warning : null;
  const primaryChartPreferences: ViewPreferences = chartStyle === "bhava"
    ? { ...viewPreferences, showSignNumbers: false, useSignIcons: false, showBhavaCusps: true }
    : chartStyle === "placidus"
      ? { ...viewPreferences, showBhavaCusps: true, cuspLabelSignStyle: viewPreferences.cuspLabelSignStyle ?? "short" }
      : viewPreferences;
  const primaryChartLanguage = chartStyle === "bhava" ? "en" : language;
  const pointInput = useMemo(() => (displayData?.input ? {
    date: displayData.input.date,
    time: displayData.input.time,
    timezone: displayData.input.timezone,
    lat: displayData.input.lat,
    lng: displayData.input.lng,
    ayanamsaDegrees: displayData.ayanamsa.degrees, // 0 for tropical charts
    ascendantLongitude: displayData.ascendant.longitude,
  } : null), [displayData]);
  const pointState = usePointPositions(pointInput, chartAsteroidKeys);
  const chartAsteroids = useMemo(() => pointState.positions.filter((position) => !position.error), [pointState.positions]);
  const unavailableAsteroids = pointState.positions.filter((position) => position.error).map((position) => position.name);
  const tableData = useMemo(() => (displayData && chartAsteroids.length ? { ...displayData, points: [...displayData.points, ...chartAsteroids] } : displayData), [displayData, chartAsteroids]);
  const cuspDetailData = chartStyle === "bhava" ? primaryChartData : displayData;
  const cuspDetailCusps = chartStyle === "bhava" ? primaryChartCusps : displayData?.houseCusps ?? [];
  const cuspDetailAscendant = chartStyle === "bhava" ? primaryChartAscendant : displayData?.ascendant ?? null;
  const kharaPoints = useMemo(() => {
    if (dashboardTab !== "core" || !displayData) return [];
    const references = [
      { name: "Lagna", position: displayData.ascendant },
      ...displayData.planets
        .filter((planet) => planet.name === "Moon")
        .map((position) => ({ name: "Moon", position })),
    ];
    return references.map(({ name, position }) => ({
      name,
      ...calculateKharaPoints(position),
    }));
  }, [dashboardTab, displayData]);
  useEffect(() => {
    if (displayData && !displayLoading) setProfileCollapsed(true);
  }, [displayData, displayLoading]);
  const displayCuspLabels = useMemo(() => {
    if (!cuspDetailAscendant || cuspDetailCusps.length !== 12) return null;
    return cuspLabels(
      cuspDetailCusps.map((cusp) => cusp.longitude),
      {
        signStyle: viewPreferences.cuspLabelSignStyle,
        degreeFormat: viewPreferences.cuspLabelDegreeFormat,
      },
      cuspDetailAscendant.longitude,
    );
  }, [cuspDetailAscendant, cuspDetailCusps, viewPreferences.cuspLabelDegreeFormat, viewPreferences.cuspLabelSignStyle]);
  const midpointReport = useMemo(() => {
    if (dashboardTab !== "midpoints" || !displayData) return null;
    const cacheKey = JSON.stringify([
      displayData.input.date,
      displayData.input.time,
      displayData.input.lat,
      displayData.input.lng,
      displayData.input.timezone,
      displayData.input.ayanamsa,
      displayData.input.zodiacMode,
      displayData.input.customAyanamsaDegrees,
      displayData.input.nodeType,
      houseSystem,
      carterZodiac,
      midpointPreferences,
    ]);
    if (midpointReportCache.has(cacheKey)) return midpointReportCache.get(cacheKey) ?? null;
    const report = createMidpointReport(displayData, midpointPreferences);
    midpointReportCache.set(cacheKey, report);
    if (midpointReportCache.size > 16) {
      const oldestKey = midpointReportCache.keys().next().value;
      if (oldestKey) midpointReportCache.delete(oldestKey);
    }
    return report;
  }, [dashboardTab, displayData, houseSystem, carterZodiac, midpointPreferences]);
  const midpointRows = useMemo(
    () => midpointReport ? visibleMidpointRows(midpointReport, midpointPreferences) : [],
    [midpointReport, midpointPreferences],
  );
  const midpointTrees = useMemo(
    () => midpointReport ? visibleMidpointTrees(midpointReport, midpointPreferences.showAllTrees) : [],
    [midpointReport, midpointPreferences.showAllTrees],
  );
  const midpointUnavailableReason = !displayData
    ? "Load a chart to view its midpoint analysis."
    : displayData.input.zodiacMode === "tropical"
      ? "Midpoint analysis uses sidereal longitudes. Switch the chart to Nirayana · Sidereal in Chart Settings."
      : null;
  const activeBirthProfile = submittedProfile ?? profile;
  const normalizeChartName = (name: string) => name === "Current transit" ? "" : name.trim() || "Birth chart";
  const chartInputsChanged = Boolean(submittedProfile && (
    normalizeChartName(profile.name) !== normalizeChartName(submittedProfile.name)
    || profile.sex !== submittedProfile.sex
    || profile.date !== submittedProfile.date
    || profile.time !== submittedProfile.time
    || placeSelectionInvalid
    || profile.city !== submittedProfile.city
    || profile.lat !== submittedProfile.lat
    || profile.lng !== submittedProfile.lng
  ));
  const referenceHouseNumber = getReferenceHouse(referenceName, displayData?.planets ?? []);
  const primaryReferenceHouseNumber = chartStyle === "bhava" ? 1 : referenceHouseNumber;
  const referenceLabel = chartStyle === "bhava" || referenceName === "Ascendant"
    ? "Ascendant"
    : ["Sun", "Moon", "Jupiter"].includes(referenceName)
      ? `${referenceName} reference`
      : `House ${primaryReferenceHouseNumber}`;
  const auxiliaryChart = auxiliaryType === "transit" ? transitData
    : auxiliaryType === "solar" || auxiliaryType === "tajika" ? data?.solarReturn
      : displayData;
  const auxiliaryAscendant = auxiliaryType === "solar" || auxiliaryType === "tajika"
    ? data?.solarReturn?.ascendant
    : auxiliaryChart?.ascendant;
  const isBhavaChalitChart = auxiliaryType === "divisional" && auxiliaryChartId === "BHAVA";
  const auxiliaryPlanets = auxiliaryType === "solar" || auxiliaryType === "tajika"
    ? data?.solarReturn?.planets
    : isBhavaChalitChart ? displayData?.bhavChalitPlanets
    : auxiliaryChart?.planets;
  const auxiliaryReferencePosition = ["Moon", "Sun"].includes(auxiliaryReferenceName)
    ? auxiliaryPlanets?.find((planet) => planet.name === auxiliaryReferenceName)
    : undefined;
  const auxiliaryReferenceHouseNumber = auxiliaryReferencePosition
    ? 1
    : getReferenceHouse(auxiliaryReferenceName);
  const auxiliaryReferenceLabel = auxiliaryReferenceName === "Ascendant"
    ? "Ascendant"
    : ["Moon", "Sun"].includes(auxiliaryReferenceName)
      ? auxiliaryReferenceName
      : `House ${auxiliaryReferenceHouseNumber}`;
  const auxiliaryPoints = auxiliaryType === "solar" || auxiliaryType === "tajika" ? [] : auxiliaryType === "transit" ? transitData?.points : isBhavaChalitChart ? displayData?.bhavChalitPoints : displayData?.points;
  const auxiliaryCusps = auxiliaryType === "solar" || auxiliaryType === "tajika" ? [] : auxiliaryType === "transit" ? transitData?.houseCusps : displayData?.houseCusps;
  const selectedAuxiliaryChart = AUXILIARY_CHARTS.find((chart) => chart.id === auxiliaryChartId) ?? AUXILIARY_CHARTS[0];
  const auxiliaryChartTitle = auxiliaryType === "divisional"
    ? selectedAuxiliaryChart.label
    : auxiliaryType === "transit"
      ? "Transit chart"
      : auxiliaryType === "solar"
        ? "Solar Return"
        : auxiliaryType === "tajika"
          ? "Tajika"
          : "Progressions";
  const auxiliaryVarga: VargaKey | number = auxiliaryType === "divisional" ? auxiliaryChartId === "BHAVA" ? 1 : auxiliaryChartId : 1;
  const solarReturnUtc = data?.solarReturn?.utc;
  const currentTransitLabel = transitData ? `${transitData.input.date} ${transitData.input.time}` : "—";
  const primaryTransitPlanets = overlayTransits
    ? chartMode === "transit" ? primaryChartData?.planets : transitData?.planets
    : undefined;
  const auxiliaryTransitPlanets = overlayTransits && auxiliaryType === "divisional"
    ? chartMode === "transit" ? auxiliaryPlanets : transitData?.planets
    : undefined;
  const sharedNorthViewBox = northChartViewBox(overlayTransits, [
    ...transitChartHouses({
      planets: primaryTransitPlanets,
      ascendant: primaryChartAscendant,
      varga: 1,
      referenceHouse: primaryReferenceHouseNumber,
      style: chartStyle,
      houseCusps: primaryChartCusps,
      preferences: primaryChartPreferences,
    }),
    ...transitChartHouses({
      planets: auxiliaryTransitPlanets,
      ascendant: auxiliaryAscendant,
      varga: auxiliaryVarga,
      referenceHouse: auxiliaryReferenceHouseNumber,
      referencePosition: auxiliaryReferencePosition,
      style: chartStyle,
      houseBasedPlacement: isBhavaChalitChart,
      houseCusps: auxiliaryCusps ?? [],
      preferences: viewPreferences,
    }),
  ]);
  const visiblePrimaryTabs = myDashboardEnabled
    ? [PRIMARY_DASHBOARD_TABS[0], { id: "my" as DashboardTab, label: "My Dashboard" }, ...PRIMARY_DASHBOARD_TABS.slice(1)]
    : PRIMARY_DASHBOARD_TABS;
  const selectedAdvancedTabLabel = ADVANCED_ANALYSIS_GROUPS
    .flatMap(({ tabs }) => tabs)
    .some(({ id }) => id === selectedDashboardTab)
    ? DASHBOARD_TABS.find(({ id }) => id === selectedDashboardTab)?.label
    : null;
  return (
    <div id="kundali-dashboard" className="relative min-w-0 space-y-4 bg-background text-foreground">
      {saveToast && (
        <div role="status" aria-live="polite" className="fixed right-4 top-4 z-[120] max-w-[calc(100vw-2rem)] rounded-lg border border-[#C05A3A]/20 bg-card px-4 py-3 text-sm font-medium text-card-foreground shadow-lg">
          {saveToast}
        </div>
      )}
      <div className="mx-auto w-full max-w-[1440px] space-y-4 2xl:max-w-[1600px]">
        <section aria-label="Birth chart controls" className="shrink-0 rounded-xl border border-border bg-card text-card-foreground shadow-sm md:rounded-2xl md:border-stone-200/80 md:shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-4 pt-3 xl:hidden">
            <div id="chart-profile" className="flex items-center gap-2 scroll-mt-4">
              <span className="grid size-7 place-items-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"><Orbit className="size-4" /></span>
              <p className="text-xs font-semibold">Chart profile</p>
            </div>
          </div>
          {profileCollapsed && (
            <div className="mx-4 mb-2 flex min-h-11 items-center justify-between gap-3 rounded-lg bg-muted/50 px-3 py-1.5 md:hidden">
              <p className="min-w-0 flex-1 break-words text-xs font-medium leading-5" title={`${activeBirthProfile.name} · ${formatBirthDate(activeBirthProfile.date)} · ${activeBirthProfile.time} · ${activeBirthProfile.city}`}>
                {activeBirthProfile.name} · {formatBirthDate(activeBirthProfile.date)} · {activeBirthProfile.time} · {activeBirthProfile.city}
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
          <form onSubmit={submitBirthChart} className={`${profileCollapsed ? "hidden md:block" : ""} min-w-0`}>
            <div className="flex flex-col gap-3 px-4 py-3.5 xl:flex-row xl:items-end">
              <div className="grid min-w-0 flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                <KundaliDashboardProfileFields
                  profileName={profile.name}
                  onCommitName={commitProfileName}
                />
                <label className="flex min-w-0 flex-col text-xs font-medium text-slate-700 dark:text-slate-300">Birth date
                  <AstroDateSelect id="birth-date" value={profile.date} required className="mt-1 w-full" onChange={(date) => {
                    setBtrOffsetSeconds(0);
                    setProfile({ date });
                  }} />
                </label>
                <label className="flex min-w-0 flex-col text-xs font-medium text-slate-700 dark:text-slate-300">Birth time
                  <AstroTimeSelect id="birth-time" value={profile.time} required className="mt-1 w-full" onChange={(time) => {
                    setBtrOffsetSeconds(0);
                    setProfile({ time });
                  }} />
                </label>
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
                      onInvalidDraftChange={setPlaceSelectionInvalid}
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
                        onChange={(event) => setCoordinateDraft((current) => ({ ...current, latitude: event.target.value }))}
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
                        onChange={(event) => setCoordinateDraft((current) => ({ ...current, longitude: event.target.value }))}
                        className="h-full min-w-0 flex-1 bg-transparent px-2 text-center text-xs tabular-nums text-stone-800 outline-none placeholder:text-stone-400 focus-visible:bg-stone-50/80 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus-visible:bg-stone-800/70"
                      />
                      <span className="relative h-full min-w-0 flex-[1.15]">
                        <select
                          aria-label="Timezone / UTC offset"
                          title={coordinateDraft.timezone}
                          required
                          value={coordinateDraft.timezone}
                          onChange={(event) => setCoordinateDraft((current) => ({ ...current, timezone: event.target.value }))}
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
              <span aria-hidden="true" className="hidden h-8 w-px shrink-0 self-end bg-stone-200 mb-1 dark:bg-stone-700 xl:block" />
              <div className="grid grid-cols-4 items-end gap-2 xl:w-[416px] shrink-0">
                <label className="flex min-w-0 flex-col text-xs font-medium text-slate-700 dark:text-slate-300">Gender
                  <span role="group" aria-label="Gender" className="mt-1 inline-flex h-10 w-full box-border items-center rounded-xl border border-stone-200/80 bg-stone-100 p-1 dark:border-stone-700 dark:bg-stone-800">
                  {([
                    { value: "male", label: "M", ariaLabel: "Male" },
                    { value: "female", label: "F", ariaLabel: "Female" },
                  ] as const).map(({ value, label, ariaLabel }) => {
                    const active = profile.sex.toLowerCase() === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-label={ariaLabel}
                        aria-pressed={active}
                        title={ariaLabel}
                        onClick={() => setProfile({ sex: value })}
                        className={`h-full min-w-0 flex-1 rounded-lg text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/40 ${active ? "bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-stone-100" : "text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-100"}`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </span>
                </label>
                <ChartNotesButton profileNotes={profile.notes} onCommitNotes={commitProfileNotes} />
                <button type="submit" title="Calculate chart" className={`inline-flex h-10 w-full min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-slate-900 px-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500/40 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200 ${chartInputsChanged ? "ring-2 ring-amber-400/60 ring-offset-1 ring-offset-card" : ""}`}>
                  Calculate
                  {chartInputsChanged && <><span className="sr-only">Chart inputs changed since calculation</span><span aria-hidden="true" className="size-1.5 rounded-full bg-amber-200" /></>}
                </button>
                <button type="button" title="Save chart" onClick={openSaveDialog} disabled={savingProfile} className="inline-flex h-10 w-full min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-[#C05A3A] px-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#AA4C30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/40 disabled:cursor-wait disabled:opacity-60">
                  <Save aria-hidden="true" className="size-3.5 shrink-0" />
                  {savingProfile ? "Saving…" : savedProfileId ? "Update" : "Save"}
                </button>
              </div>
            </div>
          </form>
          {profileActionError && <p role="alert" className="mt-2 text-xs text-rose-800 dark:text-rose-200">{profileActionError}</p>}
          {profileActionMessage && <p role="status" className="mt-2 text-xs text-emerald-700 dark:text-emerald-300">{profileActionMessage}</p>}
        </section>

        {saveDialogOpen && (
          <SaveChartDialog
            open={saveDialogOpen}
            saving={savingProfile}
            chartName={saveDialogName}
            chartSummary={`${formatBirthDate(activeProfile.date)} · ${activeProfile.time} · ${activeProfile.city || "Coordinates"}`}
            existingChart={Boolean(savedProfileId)}
            mode={saveDialogMode}
            saveError={saveDialogError}
            onClose={() => setSaveDialogOpen(false)}
            onChartNameChange={setSaveDialogName}
            onModeChange={setSaveDialogMode}
            onSave={confirmSaveProfile}
          />
        )}

        {selectedDashboardTab !== "jamakkol" && (
          <>
          <nav aria-label="Kundali analysis" className="flex min-w-0 items-center gap-2 border-b border-border">
            <div role="tablist" aria-label="Primary analysis tabs" className="no-scrollbar flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto overscroll-x-contain scroll-smooth">
              {visiblePrimaryTabs.map(({ id, label }) => (
                <button
                  key={id}
                  id={`kundali-tab-${id}`}
                  type="button"
                  role="tab"
                  aria-selected={selectedDashboardTab === id}
                  aria-controls="kundali-tab-panel"
                  onMouseEnter={() => {
                    if (id === "kp") void import("@/components/kp/KpTab");
                  }}
                  onClick={() => selectDashboardTab(id)}
                  className={`relative min-h-10 shrink-0 whitespace-nowrap px-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:transition-colors md:px-2.5 md:py-1.5 md:text-[13px] ${selectedDashboardTab === id ? "font-semibold text-[#B84E2E] after:bg-[#C05A3A]" : "text-muted-foreground after:bg-transparent hover:text-foreground hover:after:bg-border"}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div ref={advancedMenuRef} className="relative z-20 shrink-0 border-l border-border/70 pl-2">
              <button
                ref={advancedMenuTriggerRef}
                id="kundali-tab-advanced"
                type="button"
                aria-haspopup="menu"
                aria-expanded={advancedMenuOpen}
                aria-controls="advanced-analysis-menu"
                aria-label={selectedAdvancedTabLabel ? `In-Depth Analysis: ${selectedAdvancedTabLabel}` : "Advanced In-Depth Analysis"}
                onClick={() => setAdvancedMenuOpen((open) => !open)}
                className={`inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/40 xl:px-3 xl:text-sm ${selectedAdvancedTabLabel ? "border-[#C05A3A]/50 bg-[#FBE6DA] text-[#A9472A] hover:bg-[#F8DCCD] dark:border-[#C05A3A]/60 dark:bg-[#C05A3A]/15 dark:text-orange-200 dark:hover:bg-[#C05A3A]/25" : "border-[#C05A3A]/30 bg-[#FDF2EC]/80 text-[#B44E2F] hover:bg-[#FBE6DA] dark:bg-[#C05A3A]/10 dark:text-orange-200 dark:hover:bg-[#C05A3A]/20"}`}
              >
                <span className="hidden xl:inline">{selectedAdvancedTabLabel ? `✦ In-Depth: ${selectedAdvancedTabLabel}` : "✦ Advanced In-Depth Analysis"} ▾</span>
                <span className="xl:hidden">{selectedAdvancedTabLabel ? `In-Depth: ${selectedAdvancedTabLabel}` : "In-Depth Analysis"} ▾</span>
                <ChevronDown aria-hidden="true" className="size-3.5 shrink-0" />
              </button>
              {advancedMenuOpen && (
                <div
                  id="advanced-analysis-menu"
                  role="menu"
                  aria-label="Advanced In-Depth Analysis"
                  className="absolute right-0 top-full mt-2 grid max-h-[min(80dvh,42rem)] w-[min(92vw,42rem)] grid-cols-1 gap-4 overflow-y-auto rounded-2xl border border-border bg-card p-3 text-card-foreground shadow-xl sm:p-4 md:grid-cols-2"
                >
                  {ADVANCED_ANALYSIS_GROUPS.map(({ title, tabs }) => (
                    <section key={title} aria-label={title} className="min-w-0">
                      <h2 className="text-sm font-semibold">{title}</h2>
                      <div className="mt-2 space-y-1">
                        {tabs.map(({ id, subtitle }) => {
                          const label = DASHBOARD_TABS.find((tab) => tab.id === id)?.label ?? id;
                          const active = selectedDashboardTab === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              role="menuitem"
                              aria-current={active ? "page" : undefined}
                              onClick={() => {
                                selectDashboardTab(id);
                                setAdvancedMenuOpen(false);
                                advancedMenuTriggerRef.current?.focus();
                              }}
                              className={`flex w-full min-w-0 items-start justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/40 ${active ? "bg-[#FDF2EC] text-[#A9472A] dark:bg-[#C05A3A]/15 dark:text-orange-200" : "hover:bg-muted"}`}
                            >
                              <span className="min-w-0">
                                <span className="block text-xs font-semibold">{label}</span>
                                <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">{subtitle}</span>
                              </span>
                              {active && <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#C05A3A]" />}
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                  <label className="col-span-full flex cursor-pointer items-center gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={myDashboardEnabled}
                      onChange={(event) => {
                        const next = event.target.checked;
                        setMyDashboardEnabled(next);
                        try { window.localStorage.setItem("celestia-my-dashboard-enabled", next ? "1" : "0"); } catch { /* storage unavailable */ }
                        if (next) selectDashboardTab("my");
                        else if (selectedDashboardTab === "my") selectDashboardTab("core");
                      }}
                    />
                    <span>Pin <strong className="text-foreground">My Dashboard</strong> beside Core Dashboard</span>
                  </label>
                </div>
              )}
            </div>
          </nav>
          </>
        )}

        <div
          id="kundali-tab-panel"
          role={selectedDashboardTab === "jamakkol" ? "region" : "tabpanel"}
          aria-label={selectedDashboardTab === "jamakkol" ? "Jamakkol analysis" : undefined}
          aria-labelledby={selectedDashboardTab === "jamakkol" ? "main-navigation-jamakkol" : selectedAdvancedTabLabel ? "kundali-tab-advanced" : `kundali-tab-${selectedDashboardTab}`}
          aria-busy={isTabTransitionPending}
          className="min-w-0"
        >
        {isTabTransitionPending && dashboardTab !== selectedDashboardTab && (
          <CelestiaLoader
            label={`Opening ${DASHBOARD_TABS.find(({ id }) => id === selectedDashboardTab)?.label ?? "Jamakkol"}…`}
            sublabel="Loading the selected chart and calculations…"
            tone="dashboard"
          />
        )}
        <div hidden={isTabTransitionPending && dashboardTab !== selectedDashboardTab}>
        <RetainedTab active={dashboardTab === "kp"} retained={visitedTabs.has("kp")}>
          {visitedTabs.has("kp") && (
            <KPAstrology
              profile={submittedProfile ?? profile}
              language={language}
              viewPreferences={viewPreferences}
              ChartRenderer={SvgChart}
              active={dashboardTab === "kp"}
              liveMode={chartMode === "transit"}
            />
          )}
        </RetainedTab>
        <RetainedTab active={dashboardTab === "jaimini"} retained={visitedTabs.has("jaimini")}>
          {visitedTabs.has("jaimini") && (
            <JaiminiDashboard
              profile={submittedProfile ?? profile}
              data={chartMode === "birth" ? data : null}
              chartMode={chartMode}
              loading={loading}
              error={error}
              onCalculateBirthChart={calculateBirthChart}
              chartStyle={chartStyle}
              onChartStyleChange={handleChartStyleChange}
              viewPreferences={viewPreferences}
              language={language}
              ChartRenderer={SvgChart}
            />
          )}
        </RetainedTab>
        <RetainedTab active={dashboardTab === "jamakkol"} retained={visitedTabs.has("jamakkol")}>
          {visitedTabs.has("jamakkol") && (
            <JamakkolTab
              profile={submittedProfile ?? profile}
              data={chartMode === "transit" ? transitData : data}
              chartMode={chartMode}
              transitDate={transitDate}
              transitTime={transitTime}
              transitMode={transitMode}
            />
          )}
        </RetainedTab>
        <RetainedTab active={dashboardTab === "vedic-horary"} retained={visitedTabs.has("vedic-horary")}>
          {visitedTabs.has("vedic-horary") && (
            <VedicHoraryTab
              active={dashboardTab === "vedic-horary"}
              profile={submittedProfile ?? profile}
              chartStyle={chartStyle}
              viewPreferences={viewPreferences}
              ChartRenderer={SvgChart}
            />
          )}
        </RetainedTab>
        <RetainedTab active={dashboardTab === "vargas"} retained={visitedTabs.has("vargas")}>
          {visitedTabs.has("vargas") && (
            <ShodashvargaTab
              data={displayData}
              charts={SHODASHVARGA_CHARTS}
              chartMode={chartMode}
              chartStyle={chartStyle}
              referenceHouse={referenceHouseNumber}
              language={language}
              preferences={viewPreferences}
              overlay={chartMode === "birth" && overlayTransits ? transitData?.planets : undefined}
              showTransitLabels={chartMode === "transit" && overlayTransits}
              loading={displayLoading}
              error={displayError}
              ChartRenderer={SvgChart}
            />
          )}
        </RetainedTab>
        <RetainedTab active={dashboardTab === "nadi"} retained={visitedTabs.has("nadi")}>
          {visitedTabs.has("nadi") && (displayData
            ? <NadiBtrTab ascendant={displayData.ascendant} planets={displayData.planets} time={displayData.input.time} chartInput={displayData.input} onAdjustSeconds={chartMode === "birth" ? adjustBirthTime : undefined} />
            : <div className="grid min-h-48 place-items-center rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">{displayLoading ? "Calculating chart…" : displayError ?? "Calculate a chart first."}</div>)}
        </RetainedTab>
        <RetainedTab active={dashboardTab === "dasha"} retained={visitedTabs.has("dasha")}>
          {visitedTabs.has("dasha") && (
            <DashaTab
              active={dashboardTab === "dasha"}
              data={data}
              system={dashaSystem}
              onSystemChange={setDashaSystem}
              seed={dashaSeed}
              onSeedChange={setDashaSeed}
              lagnaMode={dashaLagnaMode}
              onLagnaModeChange={setDashaLagnaMode}
            />
          )}
        </RetainedTab>
        <RetainedTab active={dashboardTab === "aspects"} retained={visitedTabs.has("aspects")}>
          {visitedTabs.has("aspects") && (
            <AspectsTab data={displayData} language={language} useSignIcons={viewPreferences.useSignIcons} />
          )}
        </RetainedTab>
        <RetainedTab active={dashboardTab === "midpoints"} retained={visitedTabs.has("midpoints")}>
          {visitedTabs.has("midpoints") && (
            <MidpointsTab
              report={midpointReport}
              preferences={midpointPreferences}
              onPreferencesChange={setMidpointPreferences}
              decimal={decimalDegrees}
              unavailableReason={midpointUnavailableReason}
            />
          )}
        </RetainedTab>
        <RetainedTab active={dashboardTab === "my"} retained={visitedTabs.has("my") && myDashboardEnabled}>
          {visitedTabs.has("my") && myDashboardEnabled && (
            <MyDashboard data={displayData} Chart={SvgChart} language={language} preferences={viewPreferences} carterZodiac={carterZodiac} />
          )}
        </RetainedTab>
        <RetainedTab active={dashboardTab === "core"} retained={visitedTabs.has("core")}>
          {visitedTabs.has("core") && (
        <div className="flex flex-col gap-4">
        {displayError && <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/30 dark:text-rose-200"><AlertCircle className="mt-0.5 size-4 shrink-0" /><span>{displayError}</span></div>}
        <div>
          <PanchangStrip date={displayData?.input.date ?? profile.date} planets={displayData?.planets ?? []} language={language} />
        </div>
        <section aria-label="Calculation and birth time rectification controls" className="rounded-xl border border-border bg-white px-3 py-2 shadow-[0_1px_3px_rgba(15,23,42,0.04)] dark:bg-stone-950">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between md:gap-3">
            <CoreCalculationControls ayanamsaDegrees={displayData?.ayanamsa.degrees} />
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-border pt-1.5 md:border-0 md:pt-0">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span title="Birth Time Rectification — nudge birth time to test Lagna & D9 shifts" className="inline-flex h-6 items-center rounded-md bg-[#FBE9E1] px-2 text-[10px] font-bold tracking-wide text-[#A9472A]">BTR</span>
                <time className="font-mono text-xs font-semibold tabular-nums text-foreground" dateTime={`${activeBirthProfile.date}T${activeBirthProfile.time}`}>
                  {formatBtrTime(activeBirthProfile.time)}
                </time>
                {btrOffsetSeconds !== 0 && (
                  <span aria-label={`Birth time offset ${btrOffsetSeconds > 0 ? "plus" : "minus"} ${Math.abs(btrOffsetSeconds) / 60} minutes`} className="inline-flex h-6 items-center rounded-full bg-[#FBE9E1] px-2 text-[10px] font-semibold tabular-nums text-[#A9472A]">
                    {btrOffsetSeconds > 0 ? "+" : "-"}{Math.abs(btrOffsetSeconds) / 60}m
                  </span>
                )}
              </div>
              <div role="group" aria-label="Birth time adjustment" className="flex shrink-0 items-center gap-2">
                <div className="inline-flex h-8 items-center divide-x divide-stone-200 overflow-hidden rounded-lg border border-stone-200 bg-stone-50/60 dark:divide-stone-700 dark:border-stone-700 dark:bg-stone-900">
                  {([
                    { seconds: -300, label: "-5m", title: "Subtract 5 minutes" },
                    { seconds: -60, label: "-1m", title: "Subtract 1 minute" },
                    { seconds: 60, label: "+1m", title: "Add 1 minute" },
                    { seconds: 300, label: "+5m", title: "Add 5 minutes" },
                  ]).map(({ seconds, label, title }) => (
                    <button
                      key={seconds}
                      type="button"
                      onClick={() => adjustBirthTime(seconds)}
                      disabled={!activeBirthProfile.date || !activeBirthProfile.time}
                      title={title}
                      aria-label={title}
                      className="h-8 px-2.5 text-xs font-semibold tabular-nums text-foreground transition-colors hover:bg-stone-100 active:bg-[#FDF2EC] active:text-[#B44E2F] focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C05A3A]/50 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-stone-800 dark:active:bg-[#C05A3A]/15 dark:active:text-orange-200"
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {btrOffsetSeconds !== 0 && (
                  <button
                    type="button"
                    onClick={() => adjustBirthTime(-btrOffsetSeconds)}
                    className="h-8 rounded-lg px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        <div id="kundali-charts" className="grid w-full grid-cols-1 items-stretch gap-4 scroll-mt-4 lg:grid-cols-2 lg:gap-6">
          <div className="flex min-h-0 min-w-0 lg:col-start-1">
            <section className="relative flex h-full min-h-0 w-full flex-col rounded-xl border border-border bg-card text-card-foreground shadow-sm md:rounded-2xl md:border-stone-200/80 md:shadow-[0_1px_3px_rgba(15,23,42,0.04)]" aria-label="Primary D1 chart">
              <ChartControls
                chartMode={chartMode}
                chartStyle={chartStyle}
                onChartStyleChange={handleChartStyleChange}
                cuspSystem={cuspSystem}
                onCuspSystemChange={handleCuspSystemChange}
                onChartStylePrefetch={() => { void loadCuspCalculator(); }}
                overlayTransits={overlayTransits}
                onOverlayTransitsChange={handleTransitOverlayChange}
                ascendantLabel={primaryChartAscendant ? `${signName(primaryChartAscendant.signName, primaryChartLanguage)} rising` : primaryChartLoading ? "Calculating lagna" : "Lagna unavailable"}
                referenceName={referenceName}
                onReferenceNameChange={setReferenceName}
                onOpenSettings={() => setChartSettingsOpen(true)}
                onMaximize={() => setChartMaximized("primary")}
                transitDate={transitDate}
                transitTime={transitTime}
                transitMode={transitMode}
                onTransitDateChange={setTransitDate}
                onTransitTimeChange={setTransitTime}
                onTransitModeChange={handleTransitModeChange}
              />
              <div className="flex w-full min-w-0 flex-col items-center justify-start bg-card px-3 pt-4 pb-3">
                <div className="relative mx-auto aspect-square w-full max-w-[540px]">
                  {primaryChartData && primaryChartAscendant ? <SvgChart hideExpandButton style={chartStyle} ascendant={primaryChartAscendant} planets={primaryChartData.planets} points={chartAsteroids.length ? [...primaryChartData.points, ...chartAsteroids] : primaryChartData.points} houseCusps={primaryChartCusps} varga={1} referenceHouse={primaryReferenceHouseNumber} overlay={chartMode === "birth" && overlayTransits ? transitData?.planets : undefined} showTransitLabels={chartMode === "transit" && overlayTransits} transitRingActive={overlayTransits} sharedNorthViewBox={sharedNorthViewBox} language={primaryChartLanguage} preferences={primaryChartPreferences} /> : primaryChartLoading ? <EphemerisLoader title={cuspSystem === "kp" && chartStyle === "bhava" ? "Calculating KP cusps" : "Calculating birth chart"} description="Finding planetary positions and house cusps…" detail={`${profile.city || "Birth chart"} · Swiss Ephemeris`} activity="Calculating chart" tone="dashboard" compact /> : <div role="alert" className="grid aspect-square w-full place-items-center px-6 text-center text-xs text-destructive">{primaryChartError ?? "Chart unavailable"}</div>}
                  {overlayTransits && transitLoading && (
                    <div role="status" aria-live="polite" className="absolute right-5 top-5 z-10 inline-flex items-center gap-2 rounded-full border border-stone-300 bg-card/95 px-3 py-1.5 text-xs font-medium text-stone-700 shadow-sm dark:border-stone-700 dark:text-stone-300">
                      <LoaderCircle className="size-3.5 animate-spin" />
                      Updating transit positions
                    </div>
                  )}
                </div>
              </div>
              <footer className="mt-auto">
                <div className="mx-2 mt-3 flex flex-none flex-wrap items-center justify-between gap-x-4 gap-y-1 px-2 pb-3 text-[11px] text-slate-600 dark:text-slate-400 sm:text-xs">
                  <span className="flex items-center gap-1.5"><span className={`size-2 rounded-full ${overlayTransits && chartMode === "transit" ? "bg-[#6D28D9] dark:bg-[#C4B5FD]" : "bg-amber-600 dark:bg-amber-400"}`} /> {overlayTransits && chartMode === "transit" ? `Transit · ${currentTransitLabel}` : chartMode === "transit" ? "Current chart" : "Birth chart"}</span>
                  {overlayTransits && <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#6D28D9] dark:bg-[#C4B5FD]" /> Transit</span>}
                  <button type="button" className="flex items-center gap-1.5 rounded px-1 transition hover:bg-[hsl(var(--input))]/50" onMouseEnter={() => setHoveredPlanet("Vargottama")} onMouseLeave={() => setHoveredPlanet(null)} onFocus={() => setHoveredPlanet("Vargottama")} onBlur={() => setHoveredPlanet(null)}><span className="inline-block size-3 rounded-full border border-[#C05A3A]" /> Vargottama</button>
                  <span title="Retrograde Motion"><span className="font-bold text-rose-700 dark:text-rose-300">R</span> = retrograde</span>
                  <span className="col-span-2 min-w-0 break-words text-right sm:col-span-1" title={chartStyle === "placidus" ? `${referenceLabel} at 9 o’clock` : referenceLabel}>{chartStyle === "placidus" ? `${referenceLabel} at 9 o’clock` : referenceLabel}</span>
                </div>
                <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-[10px] text-slate-600 dark:text-slate-400">
                  <span>{overlayTransits ? chartMode === "transit" ? transitLoading ? "Refreshing current sky…" : transitError ?? "Live transit positions" : transitLoading ? "Refreshing transit sky…" : transitError ?? `Transit positions · ${currentTransitLabel}` : chartMode === "transit" ? "Current chart positions" : "Birth chart positions"}</span>
                  <span aria-hidden="true">·</span>
                  <span>House cusps: {chartStyle === "bhava" ? CUSP_SYSTEM_LABELS[cuspSystem] : houseSystem === "carter" ? "Carter (Poli-Equatorial)" : "Placidus"} · planetary houses: {chartStyle === "bhava" ? "selected cusps" : houseSystem === "carter" ? "Carter" : "Whole Sign"}</span>
                  {primaryChartWarning && <span role="status">{primaryChartWarning}</span>}
                  {data && <span className="inline-flex items-center gap-1"><Clock3 aria-hidden="true" className="size-3" /> Calculated {new Date(data.calculatedAt).toLocaleTimeString()}</span>}
                </p>
              </footer>
            </section>
          </div>

          <div className="flex min-h-0 min-w-0 lg:col-start-2 lg:row-start-1">
            <section id="auxiliary-chart" className="relative flex h-full min-h-0 w-full flex-col rounded-xl border border-border bg-card text-card-foreground shadow-sm md:rounded-2xl md:border-stone-200/80 md:shadow-[0_1px_3px_rgba(15,23,42,0.04)]" aria-label="Auxiliary chart viewer">
              <div className="flex flex-col justify-between gap-2 border-b border-border bg-muted/10 p-2.5 lg:min-h-[104px] lg:gap-2 lg:px-3 lg:py-1">
              <div className="flex min-w-0 items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{auxiliaryChartTitle}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">Companion chart</p>
                </div>
                <button
                  type="button"
                  onClick={() => setChartMaximized("auxiliary")}
                  aria-label={`Expand ${auxiliaryChartTitle} chart to fullscreen`}
                  title={`Expand ${auxiliaryChartTitle} chart to fullscreen`}
                  className="grid size-9 shrink-0 place-items-center rounded-xl border border-border bg-card text-muted-foreground transition hover:border-primary/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <Maximize2 aria-hidden="true" className="size-4" />
                </button>
              </div>
              <div className="grid flex-none grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)] lg:w-full lg:items-center lg:gap-3">
                  <label className="flex min-w-0 items-center gap-2 text-xs font-medium text-muted-foreground">
                    <span className="shrink-0">Chart</span>
                    <Select
                      value={auxiliaryType === "divisional" ? auxiliaryChartId : auxiliaryType}
                      onValueChange={(value) => {
                        if (value === "BHAVA" || value.startsWith("D")) {
                          setAuxiliaryType("divisional");
                          setAuxiliaryChartId(value);
                          setVarga(value === "BHAVA" ? 1 : Number(value.slice(1).split("-")[0]));
                        } else {
                          setAuxiliaryType(value as AuxiliaryType);
                        }
                      }}
                    >
                      <SelectTrigger aria-label="Divisional chart" title={auxiliaryType === "divisional" ? selectedAuxiliaryChart.description : undefined} className="h-11 w-full min-w-0 bg-card pr-9 text-xs lg:h-9">
                        <SelectValue placeholder="Select a chart" />
                      </SelectTrigger>
                      <SelectContent className="z-[100] !bg-card !text-foreground">
                        <SelectGroup>
                          <SelectLabel>Core charts</SelectLabel>
                          {AUXILIARY_CHARTS.filter((chart) => chart.group === "Primary").map((chart) => <SelectItem key={chart.id} value={chart.id} aria-label={`${chart.label}: ${chart.description}`}>{chart.label}</SelectItem>)}
                        </SelectGroup>
                        <SelectGroup>
                          <SelectLabel>Divisional charts</SelectLabel>
                          {AUXILIARY_CHARTS.filter((chart) => chart.group === "Divisional").map((chart) => <SelectItem key={chart.id} value={chart.id} aria-label={`${chart.label}: ${chart.description}`}>{chart.label}</SelectItem>)}
                        </SelectGroup>
                        <SelectGroup>
                          <SelectLabel>Higher vargas</SelectLabel>
                          {AUXILIARY_CHARTS.filter((chart) => chart.group === "Higher").map((chart) => <SelectItem key={chart.id} value={chart.id} aria-label={`${chart.label}: ${chart.description}`}>{chart.label}</SelectItem>)}
                        </SelectGroup>
                        <SelectGroup>
                          <SelectLabel>Other charts</SelectLabel>
                          <SelectItem value="transit">Transit chart</SelectItem>
                          <SelectItem value="solar">Solar Return (Varshaphala)</SelectItem>
                          <SelectItem value="tajika">Tajika</SelectItem>
                          <SelectItem value="progressions">Progressions</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </label>
                  <label className="flex min-w-0 items-center gap-2 text-xs font-medium text-muted-foreground">
                    <span className="shrink-0">Ref:</span>
                    <span className="relative block">
                      <select aria-label="Reference Lagna" value={auxiliaryReferenceName} onChange={(event) => setAuxiliaryReferenceName(event.target.value)} className={`${CONTROL_CLASS} w-full appearance-none pr-8`}>
                        <option value="Ascendant">Ascendant</option>
                        <option value="Moon">Moon</option>
                        <option value="Sun">Sun</option>
                        {Array.from({ length: 12 }, (_, index) => <option key={index} value={`house:${index + 1}`}>House {index + 1}</option>)}
                      </select>
                      <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-2 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    </span>
                  </label>
              </div>
              {(auxiliaryType === "solar" || auxiliaryType === "tajika") && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto]">
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Required age
                    <input type="number" min={0} max={120} value={targetAge} onChange={(event) => setTargetAge(Math.max(0, Math.min(120, Number(event.target.value))))} className={`${CONTROL_CLASS} mt-1 w-full`} />
                  </label>
                  <fieldset className="flex items-end gap-2 text-xs">
                    <legend className="sr-only">Age counting rule</legend>
                    {(["completed", "ongoing"] as const).map((mode) => <label key={mode} className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 dark:border-slate-700"><input type="radio" name="age-mode" checked={ageMode === mode} onChange={() => setAgeMode(mode)} className="accent-amber-600" /> {mode === "completed" ? "Completed age" : "Ongoing age"}</label>)}
                  </fieldset>
                </div>
              )}
              {auxiliaryType === "progressions" && (
                <div className="flex flex-wrap gap-2">
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700"><input type="checkbox" checked={nadiProgressions} onChange={(event) => setNadiProgressions(event.target.checked)} className="accent-cyan-600" /> Nadi progression</label>
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700"><input type="checkbox" checked={bhriguProgressions} onChange={(event) => setBhriguProgressions(event.target.checked)} className="accent-cyan-600" /> Bhrigu progression</label>
                </div>
              )}
              </div>
              <div className="flex w-full min-w-0 flex-col items-center justify-start bg-card px-3 pt-4 pb-3">
                <div className="relative mx-auto aspect-square w-full max-w-[540px]">
                  {auxiliaryAscendant && auxiliaryPlanets
                    ? <SvgChart hideExpandButton style={chartStyle} ascendant={auxiliaryAscendant} planets={auxiliaryPlanets} points={auxiliaryPoints ?? []} houseCusps={auxiliaryCusps ?? []} varga={auxiliaryVarga} houseBasedPlacement={isBhavaChalitChart} referenceHouse={auxiliaryReferenceHouseNumber} referencePosition={auxiliaryReferencePosition} overlay={auxiliaryType === "divisional" && chartMode === "birth" && overlayTransits ? transitData?.planets : undefined} showTransitLabels={auxiliaryType === "divisional" && chartMode === "transit" && overlayTransits} transitRingActive={auxiliaryType === "divisional" && overlayTransits} sharedNorthViewBox={auxiliaryType === "divisional" ? sharedNorthViewBox : undefined} language={language} preferences={viewPreferences} />
                    : displayLoading ? <EphemerisLoader title="Preparing chart view" description="Applying the selected chart settings…" detail={selectedAuxiliaryChart.label} activity="Updating chart" tone="dashboard" compact /> : <div className="grid aspect-square w-full place-items-center px-6 text-center text-xs text-muted-foreground">Auxiliary chart unavailable</div>}
                </div>
              </div>
              <footer className="mt-auto">
                {kharaPoints.length > 0 && <KharaStrip points={kharaPoints} language={language} />}
                {auxiliaryType === "solar" || auxiliaryType === "tajika"
                  ? <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">Exact sidereal solar return · {solarReturnUtc ? `${new Date(solarReturnUtc ?? "").toLocaleString()} UTC` : "Awaiting calculation"} · {auxiliaryReferenceLabel} reference</p>
                  : auxiliaryType === "transit" ? <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">Transit sky at chart coordinates · {currentTransitLabel} · {auxiliaryReferenceLabel} reference</p>
                    : auxiliaryType === "progressions" ? <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">Progression controls are saved in this view, but progression calculations are not yet provided by the ephemeris engine. Reference lagna: {auxiliaryReferenceLabel}.</p>
                      : <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">{auxiliaryChartId === "BHAVA" ? "Bhava Chalit" : vargaShortLabel(auxiliaryChartId)} divisional placements · whole-sign houses · {auxiliaryReferenceLabel} reference</p>}
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[hsl(var(--muted-foreground))]">
                  {auxiliaryType === "divisional" && overlayTransits && <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#6D28D9] dark:bg-[#C4B5FD]" /> Transit</span>}
                  <button type="button" className="flex items-center gap-1.5 rounded px-1 transition hover:bg-[hsl(var(--input))]/50" onMouseEnter={() => setHoveredPlanet("Vargottama")} onMouseLeave={() => setHoveredPlanet(null)} onFocus={() => setHoveredPlanet("Vargottama")} onBlur={() => setHoveredPlanet(null)}><span className="inline-block size-3 rounded-full border border-[#C05A3A]" /> Vargottama</button>
                  <span title="Retrograde Motion"><span className="font-bold text-rose-700 dark:text-rose-300">R</span> = retrograde</span>
                </div>
              </footer>
            </section>
          </div>


          <section className={`${PANEL_CLASS} order-3 min-w-0 xl:col-span-2 xl:row-start-2`}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div><p className="text-xs font-semibold">Planetary positions</p><p className="mt-0.5 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400">Swiss Ephemeris · {zodiacMode === "tropical" ? "Sayana (Tropical)" : "Nirayana (Sidereal)"} · Jaimini karakas</p></div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">Node
                  <span className="relative inline-flex">
                    <select aria-label="Rahu Ketu node mode" value={nodeType} onChange={(event) => setNodeType(event.target.value as "true" | "mean")} className={`${CONTROL_CLASS} h-8 appearance-none pr-8 text-xs`}><option value="true">True Node</option><option value="mean">Mean Node</option></select>
                    <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-2 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                  </span>
                </label>
                <details className="relative text-xs">
                  <summary className={`${CONTROL_CLASS} flex h-8 cursor-pointer list-none items-center gap-1`} aria-label="Asteroids and points on the chart">
                    Asteroids{chartAsteroidKeys.length ? ` (${chartAsteroidKeys.length})` : ""}<ChevronDown aria-hidden="true" className="size-3.5 text-slate-400" />
                  </summary>
                  <div className="absolute right-0 z-40 mt-1 w-64 rounded-lg border border-border bg-card p-2 shadow-lg">
                    <p className="mb-1 text-[11px] text-muted-foreground">Shown on the birth chart and in this table (with declination).</p>
                    <div className="mb-1 flex gap-1">
                      <button type="button" onClick={() => updateChartAsteroids(["chiron", "ceres", "pallas", "juno", "vesta", "lilith-mean"])} className="rounded border border-border px-2 py-0.5">Core</button>
                      <button type="button" onClick={() => updateChartAsteroids([])} className="rounded border border-border px-2 py-0.5">Clear</button>
                    </div>
                    <div className="max-h-56 overflow-y-auto">
                      {POINT_CATALOG.filter((item) => !availablePointKeys || availablePointKeys.includes(item.key)).map((item) => (
                        <label key={item.key} className="flex cursor-pointer items-center gap-2 py-0.5" title={item.meaning}>
                          <input type="checkbox" checked={chartAsteroidKeys.includes(item.key)} onChange={() => updateChartAsteroids(chartAsteroidKeys.includes(item.key) ? chartAsteroidKeys.filter((key) => key !== item.key) : [...chartAsteroidKeys, item.key].slice(0, 20))} />
                          <span className="w-4 text-center text-muted-foreground">{item.glyph}</span>{item.name}
                        </label>
                      ))}
                    </div>
                    {pointState.loading && <p className="mt-1 text-[11px] text-muted-foreground">Calculating…</p>}
                    {pointState.error && <p className="mt-1 text-[11px] text-destructive">{pointState.error}</p>}
                    {unavailableAsteroids.length > 0 && <p className="mt-1 text-[11px] text-amber-700">Not available (ephemeris file missing): {unavailableAsteroids.join(", ")}</p>}
                  </div>
                </details>
                <div role="group" aria-label="Longitude display format" className="flex rounded-lg bg-muted p-1">
                  {([["dms", false], ["decimal", true]] as const).map(([label, decimal]) => <button key={label} type="button" aria-pressed={decimalDegrees === decimal} onClick={() => setDecimalDegrees(decimal)} className={`rounded-md px-2 py-1.5 text-xs ${decimalDegrees === decimal ? "bg-card font-semibold text-foreground shadow-sm" : "text-muted-foreground"}`}>{label === "dms" ? "DMS" : "Decimal"}</button>)}
                </div>
              </div>
            </div>
            <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
              {tableData ? (tableData.input.zodiacMode === "tropical" ? <TropicalPlanetTable data={tableData} rows={[tableData.ascendant, ...(tableData.mc ? [{ ...tableData.mc, name: "MC", id: "tropical-mc" }] : []), ...tableData.planets.filter((planet) => chartPlanetVisible(planet, viewPreferences)), ...tableData.points.filter((point) => chartPointVisible(point, viewPreferences))]} /> : <PlanetTable data={tableData} decimal={decimalDegrees} language={language} preferences={viewPreferences} nodeType={nodeType} interceptedSigns={tableData.interceptedSigns} />) : <div className="grid h-60 place-items-center text-xs text-muted-foreground">{displayLoading ? <span className="inline-flex items-center gap-2"><LoaderCircle className="size-4 animate-spin text-primary" /> Calculating positions</span> : "No planetary data"}</div>}
            </div>
            {cuspDetailData && (
              <details className="group mt-3 rounded-lg border border-border bg-muted dark:bg-muted/40">
                <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-xs marker:content-none">
                  <Crosshair className="size-3.5 text-amber-700 dark:text-amber-300" />
                  <span className="font-medium">{chartStyle === "bhava" ? "Selected Bhava cusps" : houseSystem === "carter" ? "Carter house cusps" : "Bhava Chalit cusps"}</span><span className="text-slate-600">· {chartStyle === "bhava" ? CUSP_SYSTEM_LABELS[cuspSystem] : displayData?.houseCuspSystem}</span>
                  <ChevronDown className="ml-auto size-3.5 text-slate-600 transition group-open:rotate-180" />
                </summary>
                <div className="grid grid-cols-2 gap-1.5 border-t border-slate-200 p-2 sm:grid-cols-3 lg:grid-cols-4 dark:border-slate-800">
                  {cuspDetailCusps.map((cusp, index) => {
                    const next = cuspDetailCusps[(index + 1) % 12];
                    const span = ((next.longitude - cusp.longitude + 360) % 360).toFixed(2);
                    return <div key={cusp.house} className="rounded-md bg-card px-2 py-1.5"><p className="text-xs uppercase text-muted-foreground">House {cusp.house}</p><p className="mt-0.5 truncate font-mono text-xs">{cusp.signName} {degreeToDms(((cusp.longitude % 30) + 30) % 30)}</p><p className="mt-0.5 text-[10px] text-muted-foreground">to {next.signName} · {span}° span</p></div>;
                  })}
                </div>
                {displayCuspLabels && (
                  <div className="border-t border-slate-200 px-3 py-2 text-xs dark:border-slate-800">
                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                      <span><strong>Intercepted:</strong> {displayCuspLabels.interceptedSigns.length ? displayCuspLabels.interceptedSigns.join(", ") : "None"}</span>
                      <span><strong>Double-cusp signs:</strong> {displayCuspLabels.signsWithTwoCusps.length ? displayCuspLabels.signsWithTwoCusps.join(", ") : "None"}</span>
                    </div>
                    <p className="mt-1 text-muted-foreground">{chartStyle === "bhava" ? "Each house spans its selected cusp to the next cusp." : "Bhava Chalit comparison is available from the chart selector; cusp houses use the start-to-next-cusp spans shown above."}</p>
                  </div>
                )}
              </details>
            )}
            {(houseSystem === "carter" || houseSystem === "equal") && (
              <Suspense fallback={<SecondaryTabSkeleton />}>
                <CarterCuspsPanel
                  result={carterResult}
                  error={carterError}
                  houseSystem={houseSystem}
                  onHouseSystemChange={setHouseSystem}
                  zodiacMode={carterZodiac}
                  onZodiacModeChange={setCarterZodiac}
                  decimal={decimalDegrees}
                />
              </Suspense>
            )}
          </section>

        </div>

        </div>
          )}
        </RetainedTab>
        <RetainedTab active={dashboardTab === "ashtakavarga"} retained={visitedTabs.has("ashtakavarga")}>
          {visitedTabs.has("ashtakavarga") && (
            <div className="space-y-5">
              <div role="tablist" aria-label="Ashtakavarga and strength" className="flex flex-wrap gap-1 rounded-xl border border-border bg-card p-1 shadow-sm">
                {STRENGTH_SUBTABS.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={strengthSubtab === id} onClick={() => setStrengthSubtab(id)} className={`rounded-lg px-3 py-2 text-xs ${strengthSubtab === id ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}>{label}</button>)}
              </div>
              {strengthSubtab === "ashtakavarga" && (
                <>
                  <AshtakavargaTab data={displayData} language={language} useSignIcons={viewPreferences.useSignIcons} />
                  {displayData && <section className="rounded-xl border border-border bg-card p-4 shadow-sm"><h3 className="mb-2 text-sm font-semibold">Ashtakavarga kundli (bindus only)</h3><AshtakavargaKundli data={displayData} style={chartStyle === "south" ? "south" : "diamond"} /></section>}
                  {displayData && <AshtakavargaAdvanced data={displayData} />}
                </>
              )}
              {strengthSubtab === "dignities" && <EssentialDignitiesCard data={displayData} />}
              {strengthSubtab !== "ashtakavarga" && strengthSubtab !== "dignities" && <StrengthAnalysisTab data={displayData} section={strengthSubtab} />}
            </div>
          )}
        </RetainedTab>
        <RetainedTab active={dashboardTab === "yuddha"} retained={visitedTabs.has("yuddha")}>
          {visitedTabs.has("yuddha") && displayData && <GrahaYuddhaTab data={displayData} language={language} />}
        </RetainedTab>
        <RetainedTab active={dashboardTab === "sphuta"} retained={visitedTabs.has("sphuta")}>
          {visitedTabs.has("sphuta") && displayData && <SphutaTab data={displayData} Chart={SvgChart} language={language} preferences={viewPreferences} />}
        </RetainedTab>
        <RetainedTab active={dashboardTab === "sbc"} retained={visitedTabs.has("sbc")}>
          {visitedTabs.has("sbc") && displayData && <SarvatobhadraTab data={displayData} />}
        </RetainedTab>
        <RetainedTab active={dashboardTab === "solar-arc"} retained={visitedTabs.has("solar-arc")}>
          {visitedTabs.has("solar-arc") && (
            <SolarArcTab data={data} chartStyle={chartStyle} language={language} preferences={viewPreferences} ChartRenderer={SvgChart} />
          )}
        </RetainedTab>
        <RetainedTab active={dashboardTab === "medical"} retained={visitedTabs.has("medical")}>
          {visitedTabs.has("medical") && (
            <PredictionTab
              data={data}
              transitData={transitData}
              chartMode={chartMode}
              transitLoading={transitLoading}
              transitError={transitError}
            />
          )}
        </RetainedTab>
        <RetainedTab active={dashboardTab === "transit-calendar"} retained={visitedTabs.has("transit-calendar")}>
          {visitedTabs.has("transit-calendar") && (
            <TransitCalendarTab
              natalPlanets={data?.planets ?? []}
              active={dashboardTab === "transit-calendar"}
              profile={profile}
              ayanamsa={ayanamsa}
              zodiacMode={zodiacMode}
              customAyanamsaDegrees={customAyanamsaDegrees}
              nodeType={nodeType}
            />
          )}
        </RetainedTab>
        </div>
        </div>
      </div>
      {chartSettingsOpen && (
        <ChartSettingsDrawer
          open={chartSettingsOpen}
          onClose={closeChartSettings}
          settings={chartSettings}
          chartStyle={chartStyle}
          onApply={applyChartSettings}
        />
      )}
      {chartMaximized && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#2A211E]/85 p-3 backdrop-blur-md sm:p-6" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setChartMaximized(null);
        }}>
          <section role="dialog" aria-modal="true" aria-labelledby="maximized-chart-title" className="flex max-h-full w-full max-w-[min(96vw,1100px)] flex-col rounded-2xl border border-border bg-card p-3 shadow-2xl sm:p-5">
            <header className="mb-2 flex items-center justify-between gap-3">
              <div><h2 id="maximized-chart-title" className="text-sm font-semibold">{chartMaximized === "primary" ? `D1 ${chartMode === "transit" ? "Transit" : "Birth"} · ${referenceLabel}` : `${auxiliaryChartTitle} · ${auxiliaryReferenceLabel}`}</h2><p className="text-xs text-muted-foreground">{chartMode === "transit" ? `${currentTransitLabel} · ${profile.city}` : `${activeBirthProfile.name} · ${formatBirthDate(activeBirthProfile.date)} · ${activeBirthProfile.city}`}</p></div>
              <button type="button" onClick={() => setChartMaximized(null)} aria-label="Close maximized chart" className="grid size-9 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"><Minimize2 className="size-4" /></button>
            </header>
            <div className="min-h-0 flex-1 overflow-auto rounded-xl border border-border bg-muted p-2">
              {chartMaximized === "primary"
                ? primaryChartData && primaryChartAscendant
                  ? <div className="relative mx-auto flex aspect-square w-full max-w-[min(88vh,1000px)] items-center [&>div]:!max-w-none [&>svg]:!max-w-none"><SvgChart expandable={false} style={chartStyle} ascendant={primaryChartAscendant} planets={primaryChartData.planets} points={primaryChartData.points} houseCusps={primaryChartCusps} varga={1} referenceHouse={primaryReferenceHouseNumber} overlay={chartMode === "birth" && overlayTransits ? transitData?.planets : undefined} showTransitLabels={chartMode === "transit" && overlayTransits} transitRingActive={overlayTransits} sharedNorthViewBox={sharedNorthViewBox} language={primaryChartLanguage} preferences={primaryChartPreferences} /></div>
                  : <div role={primaryChartError ? "alert" : "status"} className="grid min-h-[50vh] place-items-center px-6 text-center text-sm text-muted-foreground">{primaryChartError ?? (primaryChartLoading ? "Calculating chart…" : "Chart is unavailable.")}</div>
                : auxiliaryAscendant && auxiliaryPlanets
                  ? <div className="relative mx-auto flex aspect-square w-full max-w-[min(88vh,1000px)] items-center [&>div]:!max-w-none [&>svg]:!max-w-none"><SvgChart expandable={false} style={chartStyle} ascendant={auxiliaryAscendant} planets={auxiliaryPlanets} points={auxiliaryPoints ?? []} houseCusps={auxiliaryCusps ?? []} varga={auxiliaryVarga} houseBasedPlacement={isBhavaChalitChart} referenceHouse={auxiliaryReferenceHouseNumber} referencePosition={auxiliaryReferencePosition} overlay={auxiliaryType === "divisional" && chartMode === "birth" && overlayTransits ? transitData?.planets : undefined} showTransitLabels={auxiliaryType === "divisional" && chartMode === "transit" && overlayTransits} transitRingActive={auxiliaryType === "divisional" && overlayTransits} sharedNorthViewBox={auxiliaryType === "divisional" ? sharedNorthViewBox : undefined} language={language} preferences={viewPreferences} /></div>
                  : <div role="status" className="grid min-h-[50vh] place-items-center px-6 text-center text-sm text-muted-foreground">{displayLoading ? "Preparing chart view…" : "Chart is unavailable."}</div>}
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"><span>{chartMaximized === "primary" ? chartStyle === "bhava" ? `Bhava Cusps · ${CUSP_SYSTEM_LABELS[cuspSystem]}` : chartStyle === "placidus" ? "Placidus · Ascendant at 9 o’clock · MC above IC" : `${chartStyle} · D1 Rasi` : `${auxiliaryChartTitle} · ${auxiliaryReferenceLabel} reference`}</span><span>{chartMode === "transit" ? "Current transit placements" : overlayTransits ? "Violet placements are current transits" : "Birth chart placements"}</span></div>
          </section>
        </div>
      )}
    </div>
  );
}
