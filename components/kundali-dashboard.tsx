"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useOptionalAuth } from "@/lib/auth-client";
import { POINT_CATALOG } from "@/src/lib/points/catalog";
import { useAvailablePointKeys, usePointPositions } from "@/src/lib/points/client";
import { OTHER_VARGA_KEYS, vargaDefinition, type VargaKey } from "@/src/lib/vargas/engine";
import {
  Activity,
  AlertCircle,
  ChevronDown,
  Info,
  LoaderCircle,
  Maximize2,
  Minimize2,
  X,
} from "lucide-react";
import Link from "next/link";
import { DASHBOARD_PATHS } from "@/lib/seo/routes";
import BirthProfileBar, { type BirthProfileDraftValidation } from "@/components/dashboard/birth-profile-bar";
import { hasBirthProfileChartChanges, normalizeBirthProfileForCalculation } from "@/components/dashboard/birth-profile-draft";
import DashboardTabBar from "@/components/dashboard/dashboard-tab-bar";
import {
  ADVANCED_ANALYSIS_GROUPS,
  DASHBOARD_TABS,
  dashboardTabFromLocation,
  retainRecentTabs,
  type DashaLagnaMode,
  type DashaSeed,
  type DashaSystem,
  type StrengthSubtab,
  type DashboardTab,
} from "@/components/dashboard/dashboard-tabs-config";
import SecondaryTabsHost, {
  RetainedTab,
  type SecondaryTabsAnalysisContext,
  type SecondaryTabsCallbacks,
} from "@/components/dashboard/secondary-tabs-host";
import type { CarterZodiac, ChartSettings, ChartStyle, CelestialLanguage, CuspSystem, EphemerisResponse, HouseSystem, MidpointPreferences, PlanetPosition, ViewPreferences } from "@/lib/kundali-types";
import ChartControls, { CoreCalculationControls } from "@/components/ChartControls";
import { SvgChart } from "@/components/charts/kundali-svg-chart";
export { SvgChart } from "@/components/charts/kundali-svg-chart";
import PlanetTable from "@/components/charts/planet-positions-table";
import HouseAnalysisTable from "@/components/charts/house-analysis-table";
import { PanchangStrip } from "@/components/dashboard/panchang-strip";
import { SIGNS, chartPlanetVisible, chartPointVisible, degreeToDms, formatBirthDate, formatBtrTime, getReferenceHouse, getSignHouse, getVargaSign, normalizeDegrees, normalizeSign, planetAtLongitude } from "@/components/charts/chart-display-helpers";
import { getBirthDateTimeDefaults, getCurrentBirthDateTime, useKundaliStore, type BirthProfile } from "@/lib/kundali-store";
import { PROFILE_DRAFT_STORAGE_KEY } from "@/lib/astrology/profile-draft";
import { formatPlanetDegree, nakshatraName, planetName, signName } from "@/lib/astrology/localization";
import { getBirthDateTimeError } from "@/lib/astrology/ephemeris-input";
import { readSavedAstrologyConfig } from "@/lib/astrology/config-storage";
import { createEphemerisUrl, fetchEphemeris } from "@/lib/astrology/ephemeris-client";
import { calculateCarterCusps, getCarterPlacementCusps, placeInCarterHouses } from "@/lib/astrology/carter-chart";
import { CUSP_SIGNS, cuspLabels } from "@/lib/astrology/cusp-labels";
import { calculateKharaPoints } from "@/lib/astrology/khara-points";
import KharaStrip from "@/components/dashboard/khara-strip";
import D1SnapshotStrip from "@/components/dashboard/d1-snapshot-strip";
import { exportKundaliPdf, exportKundaliPng } from "@/lib/charts/export-kundali-report";
import ShareChartMenu from "@/components/dashboard/share-chart-menu";
import { decodeSharePayload, type ShareChartInput } from "@/lib/charts/share-link";
import { buildChartViewModel } from "@/src/lib/chart/bhava";
import { northChartViewBox } from "@/lib/astrology/north-chart-layout";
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

const ChartSettingsDrawer = dynamic(
  () => import("@/components/kundali-dashboard-dialogs").then((module) => module.ChartSettingsDrawer),
  { loading: () => <CelestiaLoader label="Loading Chart Settings…" compact tone="dashboard" /> },
);
const SaveChartDialog = dynamic(
  () => import("@/components/kundali-dashboard-dialogs").then((module) => module.SaveChartDialog),
  { loading: () => <CelestiaLoader label="Loading saved chart form…" compact tone="dashboard" /> },
);
const TropicalPlanetTable = dynamic(() => import("@/components/dashboard-tabs/fixed-stars").then((m) => m.TropicalPlanetTable));
const CarterCuspsPanel = dynamic(() => import("@/components/dashboard-tabs/carter-cusps-panel"), {
  loading: () => <CelestiaLoader label="Preparing Carter Cusps…" sublabel="Loading house cusp analysis…" compact tone="dashboard" />,
});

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
type DashboardNavigationRequest = { tab: string; id: number };

const midpointReportCache = new Map<string, ReturnType<typeof createMidpointReport>>();

export function formatBtrOffset(seconds: number): string {
  if (seconds === 0) return "";
  const sign = seconds > 0 ? "+" : "-";
  const absolute = Math.abs(seconds);
  const days = Math.floor(absolute / 86400);
  const remaining = absolute % 86400;
  const minutes = remaining / 60;
  const parts: string[] = [];
  if (days) parts.push(`${days} day${days === 1 ? "" : "s"}`);
  if (remaining) parts.push(`${minutes} min`);
  return `${sign}${parts.join(" ")}`;
}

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
  const [profileSyncRevision, setProfileSyncRevision] = useState(0);
  const draftProfileRef = useRef(profile);
  const draftValidationRef = useRef<BirthProfileDraftValidation>({
    locationMode: "city",
    placeSelectionInvalid: false,
    coordinatesValid: true,
  });
  const saveProfileDraftRef = useRef(profile);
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
  const setProfile = useKundaliStore((state) => state.setProfile);
  const handleDraftChange = useCallback((draft: BirthProfile, validation: BirthProfileDraftValidation) => {
    draftProfileRef.current = draft;
    draftValidationRef.current = validation;
  }, []);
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
  const [positionWorkspaceTab, setPositionWorkspaceTab] = useState<"planets" | "houses">("planets");
  const [selectedDashboardTab, setSelectedDashboardTab] = useState<DashboardTab>("core");
  const [myDashboardEnabled, setMyDashboardEnabled] = useState(false);
  const [visitedTabs, setVisitedTabs] = useState<Set<DashboardTab>>(() => new Set(["core"]));
  const [isTabTransitionPending, startTabTransition] = useTransition();
  const [isWorkspaceTransitionPending, startWorkspaceTransition] = useTransition();
  const [submittedProfile, setSubmittedProfile] = useState<BirthProfile | null>(null);
  const [transitData, setTransitData] = useState<EphemerisResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [transitLoading, setTransitLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transitError, setTransitError] = useState<string | null>(null);
  const [referenceName, setReferenceName] = useState("Ascendant");
  const [cuspSystem, setCuspSystem] = useState<CuspSystem>(
    () => useKundaliStore.getState().zodiacMode === "sidereal" ? "equal" : "placidus",
  );
  const [cuspCalculator, setCuspCalculator] = useState<CuspCalculator | null>(null);
  const [cuspModuleError, setCuspModuleError] = useState<string | null>(null);
  const [kpCuspResult, setKpCuspResult] = useState<KpCuspResponse | null>(null);
  const [auxiliaryReferenceName, setAuxiliaryReferenceName] = useState("Ascendant");
  const [overlayTransits, setOverlayTransits] = useState(false);
  const [transitRefreshKey, setTransitRefreshKey] = useState(0);
  const [chartMaximized, setChartMaximized] = useState<"primary" | "auxiliary" | null>(null);
  const [chartExportError, setChartExportError] = useState<string | null>(null);
  const [chartExporting, setChartExporting] = useState<"pdf" | "png" | null>(null);
  const primaryChartExportRef = useRef<HTMLDivElement>(null);
  const companionChartExportRef = useRef<HTMLDivElement>(null);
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
  const [sharedChartName, setSharedChartName] = useState<string | null>(null);
  const [sharedChartDismissed, setSharedChartDismissed] = useState(false);
  const saveToastTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [profileActionError, setProfileActionError] = useState<string | null>(null);
  const [profileActionMessage, setProfileActionMessage] = useState<string | null>(null);
  const [analysisPreferencesLoaded, setAnalysisPreferencesLoaded] = useState(false);
  const cuspCalculatorPromise = useRef<Promise<CuspCalculator> | null>(null);
  const initialProfileSubmitted = useRef(false);
  const immediateChartRequest = useRef(true);
  const openedSavedProfileId = useRef<string | null>(null);
  const sharedChartHandled = useRef(false);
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
      cuspSystem: state.zodiacMode === "sidereal" ? "equal" : "placidus",
      midpointPreferences: state.midpointPreferences,
      showArudhaPadas: state.viewPreferences.showArudhaPadas,
      arudhaPadaMode: state.viewPreferences.arudhaPadaMode,
    }, state.zodiacMode);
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
      const { tab: nextTab, replacementSearch } = dashboardTabFromLocation(
        window.location.pathname,
        window.location.search,
      );
      if (replacementSearch !== null) {
        window.history.replaceState(
          window.history.state,
          "",
          `${window.location.pathname}${replacementSearch}${window.location.hash}`,
        );
      }
      setSelectedDashboardTab(nextTab);
      setVisitedTabs((visited) => retainRecentTabs(visited, nextTab));
      startTabTransition(() => setDashboardTab(nextTab));
    };
    syncTab();
    window.addEventListener("popstate", syncTab);
    return () => window.removeEventListener("popstate", syncTab);
  }, []);

  useEffect(() => {
    if (!navigationRequest) return;
    const requested = navigationRequest.tab as DashboardTab;
    setSelectedDashboardTab(requested);
    setVisitedTabs((visited) => retainRecentTabs(visited, requested));
    startTabTransition(() => setDashboardTab(requested));
  }, [navigationRequest]);

  useEffect(() => {
    const defaults = getBirthDateTimeDefaults(profile);
    if (defaults) {
      setProfile(defaults);
      setProfileSyncRevision((revision) => revision + 1);
    }
  }, [profile.date, profile.time, setProfile]);

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("s");
    if (!token) return;
    const payload = decodeSharePayload(token);
    if (!payload) return;

    sharedChartHandled.current = true;
    const birthProfile: BirthProfile = {
      id: "",
      name: payload.n ?? "Anonymous Chart",
      sex: payload.s === "F" ? "female" : "male",
      date: payload.d,
      time: payload.t,
      lat: payload.la,
      lng: payload.ln,
      timezone: payload.tz,
      city: payload.c,
      notes: "",
    };
    const store = useKundaliStore.getState();
    store.setProfile(birthProfile);
    store.setZodiacMode(payload.z);
    if (payload.ay) store.setAyanamsa(payload.ay);
    store.setHouseSystem(payload.hs);
    store.setChartStyle(payload.st);
    store.setVarga(payload.vg);
    setAuxiliaryType("divisional");
    setAuxiliaryChartId(`D${payload.vg}`);
    setReferenceName(payload.rl === "moon" ? "Moon" : payload.rl === "sun" ? "Sun" : "Ascendant");
    setCuspSystem(payload.hs);
    setProfileSyncRevision((revision) => revision + 1);
    setSubmittedProfile(birthProfile);
    setSavedProfileId(null);
    setBtrOffsetSeconds(0);
    setSharedChartName(birthProfile.name);
    setSharedChartDismissed(false);
    initialProfileSubmitted.current = true;
    immediateChartRequest.current = true;
    setChartMode("birth");
  }, []);

  useEffect(() => {
    const chartId = new URLSearchParams(window.location.search).get("chartId");
    if (sharedChartHandled.current || !chartId || !clerkUserId || openedSavedProfileId.current === chartId) return;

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
      setProfileSyncRevision((revision) => revision + 1);
      setBtrOffsetSeconds(0);
      setSavedProfileId(savedProfile.id);
      initialProfileSubmitted.current = true;
      immediateChartRequest.current = true;
      setSubmittedProfile({ ...birthProfile, name: birthProfile.name.trim() || "Birth chart" });
      setChartMode("birth");
      setSelectedDashboardTab("core");
      setVisitedTabs((visited) => retainRecentTabs(visited, "core"));
      startTabTransition(() => setDashboardTab("core"));
      setProfileActionError(null);
      setProfileActionMessage(`Loaded ${birthProfile.name || "saved chart"}. Choose Update chart to save changes.`);
      window.requestAnimationFrame(() => {
        document.getElementById("kundali-charts")?.scrollIntoView({ block: "start", behavior: "smooth" });
      });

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
    if (sharedChartHandled.current) return;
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
    setProfileSyncRevision((revision) => revision + 1);
    setBtrOffsetSeconds(0);
    setSavedProfileId(draft.id || null);
    initialProfileSubmitted.current = true;
    immediateChartRequest.current = true;
    setSubmittedProfile({ ...draft, name: draft.name.trim() || "Birth chart" });
    setChartMode("birth");
    setSelectedDashboardTab("core");
    setVisitedTabs((visited) => retainRecentTabs(visited, "core"));
    startTabTransition(() => setDashboardTab("core"));
    setProfileActionMessage(draft.id
      ? `Loaded ${draft.name || "saved chart"}. Choose Update chart to save changes.`
      : "Your chart details were restored. Choose Save chart to add them to your account.");
    window.requestAnimationFrame(() => {
      document.getElementById("kundali-charts")?.scrollIntoView({ block: "start", behavior: "smooth" });
    });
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
    setProfileSyncRevision((revision) => revision + 1);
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
  const calculateBirthChart = (
    draft: BirthProfile,
    validation: BirthProfileDraftValidation,
    { switchToCore = true }: { switchToCore?: boolean } = {},
  ) => {
    const dateTimeError = getBirthDateTimeError(draft.date, draft.time);
    if (dateTimeError) {
      setError(dateTimeError);
      return false;
    }
    if (validation.locationMode === "coords" && !validation.coordinatesValid) {
      setError("Enter a latitude from −90 to 90 and longitude from −180 to 180.");
      return false;
    }
    if (!draft.date || !draft.time || !Number.isFinite(draft.lat) || !Number.isFinite(draft.lng) || draft.lat < -90 || draft.lat > 90 || draft.lng < -180 || draft.lng > 180 || !draft.timezone) {
      setError("Enter a valid birth date, time, and city before submitting.");
      return false;
    }
    if (validation.locationMode === "city" && validation.placeSelectionInvalid) {
      setError("Choose a birth place from the suggestions or apply its coordinates.");
      return false;
    }
    const submittedDraft = normalizeBirthProfileForCalculation(draft);
    immediateChartRequest.current = true;
    setProfile(submittedDraft);
    setSubmittedProfile(submittedDraft);
    setBtrOffsetSeconds(0);
    setChartMode("birth");
    setError(null);
    if (switchToCore) {
      setSelectedDashboardTab("core");
      setVisitedTabs((visited) => retainRecentTabs(visited, "core"));
      startTabTransition(() => setDashboardTab("core"));
    }
    window.requestAnimationFrame(() => {
      document.getElementById("kundali-charts")?.scrollIntoView({ block: "start", behavior: "smooth" });
    });
    return true;
  };
  useEffect(() => {
    if (chartMode === "birth") {
      jaiminiAutoloadKey.current = null;
      return;
    }
    if (dashboardTab !== "jaimini") return;
    const draft = draftProfileRef.current;
    const validation = draftValidationRef.current;
    const key = JSON.stringify([draft.date, draft.time, draft.timezone, draft.lat, draft.lng, draft.name, draft.sex]);
    if (jaiminiAutoloadKey.current === key) return;
    if (calculateBirthChart(draft, validation)) jaiminiAutoloadKey.current = key;
  }, [chartMode, dashboardTab]);
  const redirectToSignIn = (draft: BirthProfile) => {
    try {
      window.sessionStorage.setItem(
        PROFILE_DRAFT_STORAGE_KEY,
        JSON.stringify({ ...draft, name: draft.name === "Current transit" ? "" : draft.name }),
      );
    } catch {
      setProfileActionError("Your browser couldn't keep this chart while you sign in. Copy your details and try again.");
      return;
    }
    window.location.assign(`/login?callbackUrl=${encodeURIComponent("/#kundali-charts")}`);
  };
  const saveProfile = async (
    targetId: string | null,
    chartName: string,
    draft: BirthProfile,
    validation: BirthProfileDraftValidation,
  ) => {
    setProfileActionError(null);
    setProfileActionMessage(null);
    setSaveDialogError(null);
    if (!draft.date || !draft.time || !draft.timezone) {
      setSaveDialogError("Add a birth date and time before saving this chart.");
      return false;
    }
    if (validation.locationMode === "coords" && !validation.coordinatesValid) {
      setSaveDialogError("Enter a latitude from −90 to 90 and longitude from −180 to 180.");
      return false;
    }
    if (validation.locationMode === "city" && validation.placeSelectionInvalid) {
      setSaveDialogError("Choose a birth place from the suggestions or apply its coordinates before saving.");
      return false;
    }

    setProfile(draft);
    setSavingProfile(true);
    try {
      const response = await fetch("/api/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...draft,
          name: chartName === "Current transit" ? "" : chartName,
          id: targetId,
        }),
      });
      if (response.status === 401) {
        redirectToSignIn(draft);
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
  const openSaveDialog = async (draft: BirthProfile, validation: BirthProfileDraftValidation) => {
    setProfile(draft);
    saveProfileDraftRef.current = draft;
    if (!isSignedIn) {
      redirectToSignIn(draft);
      return;
    }

    setProfileActionError(null);
    setProfileActionMessage(null);
    setSaveDialogError(null);
    const enteredChartName = draft.name.trim() === "Current transit" ? "" : draft.name.trim();
    setSaveDialogMode("update");
    setSaveDialogName(enteredChartName);
    if (enteredChartName) {
      // Quick save; if it fails (e.g. the name is taken) open the dialog so the error and options are visible.
      if (await saveProfile(savedProfileId, enteredChartName, draft, validation)) setSaveDialogOpen(false);
      else setSaveDialogOpen(true);
      return;
    }
    setSaveDialogOpen(true);
  };
  const confirmSaveProfile = async (mode: "update" | "copy", chartName: string) => {
    const targetId = mode === "update" ? savedProfileId : null;
    if (await saveProfile(targetId, chartName, saveProfileDraftRef.current, draftValidationRef.current)) setSaveDialogOpen(false);
  };
  const adjustBirthTime = (seconds: number) => {
    const baseProfile = draftProfileRef.current;
    if (!baseProfile.date || !baseProfile.time) return;
    setProfile(baseProfile);
    adjustTime(seconds);
    const adjustedProfile = useKundaliStore.getState().profile;
    const name = baseProfile.name === "Current transit" ? "Birth chart" : baseProfile.name.trim() || "Birth chart";
    setProfile({ name });
    setSubmittedProfile({
      ...baseProfile,
      date: adjustedProfile.date,
      time: adjustedProfile.time,
      name,
    });
    setProfileSyncRevision((revision) => revision + 1);
    setBtrOffsetSeconds((current) => current + seconds);
    setChartMode("birth");
  };
  const handleSaveDraft = (draft: BirthProfile, validation: BirthProfileDraftValidation) => {
    void openSaveDialog(draft, validation);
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
  const referenceHouseNumber = getReferenceHouse(referenceName, displayData?.planets ?? []);
  const primaryReferenceHouseNumber = chartStyle === "bhava" ? 1 : referenceHouseNumber;
  const tableReferenceSignIndex = displayData
    ? chartStyle !== "bhava" && ["Sun", "Moon", "Jupiter"].includes(referenceName)
      ? displayData.planets.find((planet) => planet.name === referenceName)?.sign ?? displayData.ascendant.sign
      : normalizeSign(displayData.ascendant.sign + primaryReferenceHouseNumber - 1)
    : 0;
  const tableHouseSystemName = houseSystem === "carter" ? "Carter" : houseSystem === "equal" ? "Equal" : "Placidus";
  const tableInterceptedSigns = useMemo(() => {
    const cuspSource = houseSystem === "equal" ? sourceDisplayData : displayData;
    if (!cuspSource || cuspSource.houseCusps.length !== 12) return [];
    return cuspLabels(
      cuspSource.houseCusps.map((cusp) => cusp.longitude),
      { signStyle: "full" },
      cuspSource.ascendant.longitude,
    ).boxes.filter((box) => box.intercepted).map((box) => box.signIndex);
  }, [displayData, houseSystem, sourceDisplayData]);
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
  const currentTransitLabel = transitData ? `${transitData.input.date} ${transitData.input.time}` : "—";
  const exportTransitTimestamp = transitData
    ? `${formatBirthDate(transitData.input.date)} · ${formatBtrTime(transitData.input.time)}`
    : `${formatBirthDate(transitDate)} · ${formatBtrTime(transitTime)}`;
  const createFullChartExportInput = (): import("@/lib/charts/export-kundali-report").KundaliExportInput | null => {
    const primarySvg = primaryChartExportRef.current?.querySelector("svg") ?? primaryChartExportRef.current;
    const companionSvg = companionChartExportRef.current?.querySelector("svg") ?? companionChartExportRef.current;
    if (!displayData || !primarySvg || !companionSvg) return null;
    const cuspLabel = chartStyle === "bhava"
      ? CUSP_SYSTEM_LABELS[cuspSystem]
      : houseSystem === "carter"
        ? "Carter (Poli-Equatorial)"
        : houseSystem === "equal"
          ? "Equal"
          : "Placidus";
    return {
      primarySvg,
      companionSvg,
      chartName: chartMode === "transit" ? "Live Moment Chart" : activeBirthProfile.name || "Birth Chart",
      chartMode,
      profile: activeBirthProfile,
      activeData: displayData,
      birthData: data,
      primaryChartTitle: `D1 · ${chartStyle === "diamond" ? "North" : chartStyle === "bhava" ? "Bhava Cusps" : `${chartStyle[0].toUpperCase()}${chartStyle.slice(1)}`}`,
      companionChartTitle: auxiliaryChartTitle,
      primaryReference: referenceLabel,
      companionReference: auxiliaryReferenceLabel,
      houseCusps: cuspLabel,
      overlayTransits,
      transitTimestamp: exportTransitTimestamp,
      kharaPoints,
    };
  };

  const shareInput: ShareChartInput = {
    name: chartMode === "transit" ? "Live Moment Chart" : activeBirthProfile.name || "Vedic Birth Chart",
    sex: activeBirthProfile.sex,
    date: activeBirthProfile.date,
    time: activeBirthProfile.time.length === 5 ? `${activeBirthProfile.time}:00` : activeBirthProfile.time,
    city: activeBirthProfile.city,
    lat: activeBirthProfile.lat,
    lng: activeBirthProfile.lng,
    timezone: activeBirthProfile.timezone,
    zodiacMode,
    ayanamsa,
    houseSystem,
    chartStyle,
    varga: auxiliaryType === "divisional" && auxiliaryChartId !== "BHAVA"
      ? Number(auxiliaryChartId.slice(1).split("-")[0]) || varga
      : varga,
    referenceLagna: referenceName.toLowerCase() === "moon"
      ? "moon"
      : referenceName.toLowerCase() === "sun"
        ? "sun"
        : "ascendant",
    lagnaSign: displayData?.ascendant.signName,
    moonSign: displayData?.planets.find((planet) => planet.name.toLowerCase() === "moon")?.signName,
    nakshatra: displayData?.planets.find((planet) => planet.name.toLowerCase() === "moon")?.nakshatraName,
  };

  const createShareImageInput = (anonymous: boolean) => {
    const report = createFullChartExportInput();
    if (!report) return null;
    const publicName = anonymous ? "Anonymous Chart" : report.profile.name;
    return {
      ...report,
      chartName: anonymous ? "Anonymous Chart" : report.chartName,
      profile: { ...report.profile, name: publicName, notes: "" },
    };
  };

  const handleFullChartExport = async (format: "pdf" | "png", reportInputOverride?: import("@/lib/charts/export-kundali-report").KundaliExportInput) => {
    setChartExportError(null);
    const reportInput = reportInputOverride ?? createFullChartExportInput();
    if (!reportInput) {
      setChartExportError("Both active charts must finish calculating before they can be exported.");
      return;
    }
    setChartExporting(format);

    try {
      if (format === "pdf") {
        const { jsPDF } = await import("jspdf");
        await exportKundaliPdf(reportInput, jsPDF);
      } else {
        await exportKundaliPng(reportInput);
      }
    } catch (error) {
      console.error(`[kundali] Unable to export full chart ${format.toUpperCase()} report.`, error);
      setChartExportError(error instanceof Error ? error.message : `The chart ${format.toUpperCase()} report could not be exported.`);
    } finally {
      setChartExporting(null);
    }
  };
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
  const analysisContext: SecondaryTabsAnalysisContext = {
    profile,
    chartProfile: activeBirthProfile,
    data,
    displayData,
    transitData,
    chartMode,
    transitDate,
    transitTime,
    transitMode,
    chartStyle,
    language,
    viewPreferences,
    overlayTransits,
    loading,
    error,
    displayLoading,
    displayError,
    transitLoading,
    transitError,
    referenceHouseNumber,
    midpointReport,
    midpointPreferences,
    midpointUnavailableReason,
    decimalDegrees,
    strengthSubtab,
    dashaSystem,
    dashaSeed,
    dashaLagnaMode,
    carterZodiac,
    ayanamsa,
    zodiacMode,
    customAyanamsaDegrees,
    nodeType,
    shodashvargaCharts: SHODASHVARGA_CHARTS,
  };
  const secondaryTabCallbacks: SecondaryTabsCallbacks = {
    onCalculateBirthChart: () => {
      calculateBirthChart(draftProfileRef.current, draftValidationRef.current, { switchToCore: false });
    },
    onChartStyleChange: handleChartStyleChange,
    onAdjustSeconds: adjustBirthTime,
    onMidpointPreferencesChange: setMidpointPreferences,
    onStrengthSubtabChange: setStrengthSubtab,
    onDashaSystemChange: setDashaSystem,
    onDashaSeedChange: setDashaSeed,
    onDashaLagnaModeChange: setDashaLagnaMode,
  };
  return (
    <div id="kundali-dashboard" className="relative min-w-0 space-y-4 bg-background text-foreground">
      {saveToast && (
        <div role="status" aria-live="polite" className="fixed right-4 top-4 z-[120] max-w-[calc(100vw-2rem)] rounded-lg border border-[#C05A3A]/20 bg-card px-4 py-3 text-sm font-medium text-card-foreground shadow-lg">
          {saveToast}
        </div>
      )}
      <div className="mx-auto w-full max-w-[1440px] space-y-4 2xl:max-w-[1600px]">
        <BirthProfileBar
          profile={profile}
          submittedProfile={submittedProfile}
          syncRevision={profileSyncRevision}
          savedProfileId={savedProfileId}
          savingProfile={savingProfile}
          profileActionError={profileActionError}
          profileActionMessage={profileActionMessage}
          onClearBtrOffset={() => setBtrOffsetSeconds(0)}
          onDraftChange={handleDraftChange}
          onCalculate={calculateBirthChart}
          onSave={handleSaveDraft}
        />

        {saveDialogOpen && (
          <SaveChartDialog
            open={saveDialogOpen}
            saving={savingProfile}
            chartName={saveDialogName}
            chartSummary={`${formatBirthDate(saveProfileDraftRef.current.date)} · ${saveProfileDraftRef.current.time} · ${saveProfileDraftRef.current.city || "Coordinates"}`}
            existingChart={Boolean(savedProfileId)}
            mode={saveDialogMode}
            saveError={saveDialogError}
            onClose={() => setSaveDialogOpen(false)}
            onChartNameChange={setSaveDialogName}
            onModeChange={setSaveDialogMode}
            onSave={confirmSaveProfile}
          />
        )}

        {sharedChartName && !sharedChartDismissed && (
          <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs text-emerald-800">
            <span className="inline-flex min-w-0 flex-1 items-center gap-1.5 font-medium">
              <Info aria-hidden="true" className="size-3.5 shrink-0" />
              <span className="truncate">Viewing shared chart · {sharedChartName}</span>
            </span>
            <button type="button" onClick={() => handleSaveDraft(draftProfileRef.current, draftValidationRef.current)} className="font-semibold underline decoration-emerald-700/40 underline-offset-2 hover:decoration-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40">
              Save to my charts
            </button>
            <button
              type="button"
              onClick={() => {
                const url = new URL(window.location.href);
                ["s", "j", "chartId", "chart", "cusps"].forEach((key) => url.searchParams.delete(key));
                window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
                window.location.reload();
              }}
              className="font-semibold underline decoration-emerald-700/40 underline-offset-2 hover:decoration-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40"
            >
              Reset to live / new chart
            </button>
            <button type="button" aria-label="Dismiss shared chart notice" onClick={() => setSharedChartDismissed(true)} className="grid size-6 shrink-0 place-items-center rounded-md text-emerald-700 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40">
              <X aria-hidden="true" className="size-3.5" />
            </button>
          </div>
        )}

        {selectedDashboardTab !== "jamakkol" && (
          <DashboardTabBar
            selectedTab={selectedDashboardTab}
            myDashboardEnabled={myDashboardEnabled}
            onSelect={selectDashboardTab}
            onMyDashboardEnabledChange={setMyDashboardEnabled}
          />
        )}

        <div
          id="kundali-tab-panel"
          role={selectedDashboardTab === "jamakkol" ? "region" : "tabpanel"}
          aria-label={selectedDashboardTab === "jamakkol" ? "Jamakkol analysis" : undefined}
          aria-labelledby={selectedDashboardTab === "jamakkol" ? "main-navigation-jamakkol" : ADVANCED_ANALYSIS_GROUPS.some(({ tabs }) => tabs.some(({ id }) => id === selectedDashboardTab)) ? "kundali-tab-advanced" : `kundali-tab-${selectedDashboardTab}`}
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
        <SecondaryTabsHost
          dashboardTab={dashboardTab}
          visitedTabs={visitedTabs}
          myDashboardEnabled={myDashboardEnabled}
          analysisContext={analysisContext}
          callbacks={secondaryTabCallbacks}
        />
        <RetainedTab active={dashboardTab === "core"} retained={visitedTabs.has("core")}>
          {visitedTabs.has("core") && (
        <div className="flex flex-col gap-4">
        {displayError && <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/30 dark:text-rose-200"><AlertCircle className="mt-0.5 size-4 shrink-0" /><span>{displayError}</span></div>}
        <div>
          <PanchangStrip date={displayData?.input.date ?? profile.date} planets={displayData?.planets ?? []} language={language} />
        </div>
        <section aria-label="Calculation and birth time rectification controls" className="rounded-xl border border-border bg-white px-3 py-2 shadow-[0_1px_3px_rgba(15,23,42,0.04)] dark:bg-stone-950">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between md:gap-3 min-[1240px]:flex-nowrap">
            <CoreCalculationControls ayanamsaDegrees={displayData?.ayanamsa.degrees} />
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-border pt-1.5 md:border-0 md:pt-0 min-[1240px]:flex-nowrap">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span title="Birth Time Rectification — nudge birth time to test Lagna & D9 shifts" className="inline-flex h-6 items-center rounded-md bg-[#FBE9E1] px-2 text-[10px] font-bold tracking-wide text-[#A9472A]">BTR</span>
                {btrOffsetSeconds !== 0 && (
                  <button
                    type="button"
                    title="Reset birth time adjustment"
                    onClick={() => adjustBirthTime(-btrOffsetSeconds)}
                    className="inline-flex h-6 items-center gap-1 rounded-full bg-[#FBE9E1] px-2 text-[10px] font-semibold tabular-nums text-[#A9472A]"
                  >
                    {formatBtrOffset(btrOffsetSeconds)} <span aria-hidden="true">↺</span>
                  </button>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2 min-[1240px]:flex-nowrap">
                <div role="group" aria-label="Birth time adjustment" className="flex w-full shrink-0 flex-col gap-1 sm:w-auto">
                  <div className="hidden min-[1240px]:inline-flex h-8 items-center divide-x divide-stone-200 overflow-hidden rounded-lg border border-stone-200 bg-stone-50/60 dark:divide-stone-700 dark:border-stone-700 dark:bg-stone-900">
                    {([
                      { seconds: -86400, label: "-1 day", title: "Subtract 1 day", outer: true },
                      { seconds: -300, label: "-5 min", title: "Subtract 5 minutes", outer: false },
                      { seconds: -60, label: "-1 min", title: "Subtract 1 minute", outer: false },
                      { seconds: 60, label: "+1 min", title: "Add 1 minute", outer: false },
                      { seconds: 300, label: "+5 min", title: "Add 5 minutes", outer: false },
                      { seconds: 86400, label: "+1 day", title: "Add 1 day", outer: true },
                    ]).map(({ seconds, label, title }) => (
                      <button
                        key={seconds}
                        type="button"
                        onClick={() => adjustBirthTime(seconds)}
                        disabled={!activeBirthProfile.date || !activeBirthProfile.time}
                        title={title}
                        aria-label={title}
                        className={`h-8 whitespace-nowrap px-2 text-xs font-semibold tabular-nums text-foreground transition-colors hover:bg-stone-100 active:bg-[#FDF2EC] active:text-[#B44E2F] focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C05A3A]/50 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-stone-800 ${title.includes("1 day") ? "bg-stone-100/70" : ""}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-4 gap-1 min-[1240px]:hidden">
                    {[
                      { seconds: -300, label: "-5 min" },
                      { seconds: -60, label: "-1 min" },
                      { seconds: 60, label: "+1 min" },
                      { seconds: 300, label: "+5 min" },
                    ].map(({ seconds, label }) => (
                      <button key={seconds} type="button" onClick={() => adjustBirthTime(seconds)} disabled={!activeBirthProfile.date || !activeBirthProfile.time} className="min-h-10 rounded-lg border border-stone-200 bg-stone-50 px-1 text-xs font-semibold tabular-nums">{label}</button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-1 min-[1240px]:hidden">
                    {[
                      { seconds: -86400, label: "-1 day" },
                      { seconds: 86400, label: "+1 day" },
                    ].map(({ seconds, label }) => (
                      <button key={seconds} type="button" onClick={() => adjustBirthTime(seconds)} disabled={!activeBirthProfile.date || !activeBirthProfile.time} className="min-h-10 rounded-lg border border-stone-200 bg-stone-100/70 px-1 text-xs font-semibold tabular-nums">{label}</button>
                    ))}
                  </div>
                </div>
                <ShareChartMenu
                  input={shareInput}
                  disabled={!displayData || !primaryChartData || !auxiliaryAscendant || !auxiliaryPlanets}
                  imageInput={createShareImageInput}
                  onPdf={(report) => handleFullChartExport("pdf", report)}
                  onPng={(report) => handleFullChartExport("png", report)}
                />
              </div>
            </div>
          </div>
          {chartExportError && <p role="alert" className="mt-2 text-xs text-destructive">{chartExportError}</p>}
        </section>

        <div id="kundali-charts" className="grid w-full grid-cols-1 items-stretch gap-4 scroll-mt-4 xl:grid-cols-2 xl:gap-6">
          <div className="flex min-h-0 min-w-0">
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
                <div ref={primaryChartExportRef} className="relative mx-auto aspect-square w-full max-w-[540px]">
                  {primaryChartData && primaryChartAscendant ? <SvgChart hideExpandButton style={chartStyle} ascendant={primaryChartAscendant} planets={primaryChartData.planets} points={chartAsteroids.length ? [...primaryChartData.points, ...chartAsteroids] : primaryChartData.points} houseCusps={primaryChartCusps} varga={1} referenceHouse={primaryReferenceHouseNumber} overlay={chartMode === "birth" && overlayTransits ? transitData?.planets : undefined} showTransitLabels={chartMode === "transit" && overlayTransits} transitRingActive={overlayTransits} sharedNorthViewBox={sharedNorthViewBox} language={primaryChartLanguage} preferences={primaryChartPreferences} /> : primaryChartLoading ? <EphemerisLoader title={cuspSystem === "kp" && chartStyle === "bhava" ? "Calculating KP cusps" : "Calculating birth chart"} description="Finding planetary positions and house cusps…" detail={`${profile.city || "Birth chart"} · Swiss Ephemeris`} activity="Calculating chart" tone="dashboard" compact /> : <div role="alert" className="grid aspect-square w-full place-items-center px-6 text-center text-xs text-destructive">{primaryChartError ?? "Chart unavailable"}</div>}
                  {overlayTransits && transitLoading && (
                    <div role="status" aria-live="polite" className="absolute right-5 top-5 z-10 inline-flex items-center gap-2 rounded-full border border-stone-300 bg-card/95 px-3 py-1.5 text-xs font-medium text-stone-700 shadow-sm dark:border-stone-700 dark:text-stone-300">
                      <LoaderCircle className="size-3.5 animate-spin" />
                      Updating transit positions
                    </div>
                  )}
                </div>
                <D1SnapshotStrip data={data} language={language} onViewDasha={() => selectDashboardTab("dasha")} />
              </div>
            </section>
          </div>

          <div className="flex min-h-0 min-w-0 xl:col-start-2 xl:row-start-1">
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
                      <select aria-label="Reference Lagna" value={auxiliaryReferenceName} onChange={(event) => setAuxiliaryReferenceName(event.target.value)} className={`${CONTROL_CLASS} h-11 w-full appearance-none rounded-lg pr-8 lg:h-9`}>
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
                <div ref={companionChartExportRef} className="relative mx-auto aspect-square w-full max-w-[540px]">
                  {auxiliaryAscendant && auxiliaryPlanets
                    ? <SvgChart hideExpandButton style={chartStyle} ascendant={auxiliaryAscendant} planets={auxiliaryPlanets} points={auxiliaryPoints ?? []} houseCusps={auxiliaryCusps ?? []} varga={auxiliaryVarga} houseBasedPlacement={isBhavaChalitChart} referenceHouse={auxiliaryReferenceHouseNumber} referencePosition={auxiliaryReferencePosition} overlay={auxiliaryType === "divisional" && chartMode === "birth" && overlayTransits ? transitData?.planets : undefined} showTransitLabels={auxiliaryType === "divisional" && chartMode === "transit" && overlayTransits} transitRingActive={auxiliaryType === "divisional" && overlayTransits} sharedNorthViewBox={auxiliaryType === "divisional" ? sharedNorthViewBox : undefined} language={language} preferences={viewPreferences} />
                    : displayLoading ? <EphemerisLoader title="Preparing chart view" description="Applying the selected chart settings…" detail={selectedAuxiliaryChart.label} activity="Updating chart" tone="dashboard" compact /> : <div className="grid aspect-square w-full place-items-center px-6 text-center text-xs text-muted-foreground">Auxiliary chart unavailable</div>}
                </div>
                <KharaStrip points={kharaPoints} language={language} />
              </div>
            </section>
          </div>

          {overlayTransits && (
            <div className="flex justify-end xl:col-span-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-2.5 py-1 text-[10px] font-medium text-violet-800">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-violet-600" />
                Transit · {exportTransitTimestamp}
              </span>
            </div>
          )}

          <section className={`${PANEL_CLASS} order-3 min-w-0 xl:col-span-2 xl:row-start-2`}>
            <div className="mb-3 flex min-w-0 flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold">Planetary positions</p>
                  <p className="mt-0.5 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    {positionWorkspaceTab === "planets"
                      ? `Swiss Ephemeris · ${zodiacMode === "tropical" ? "Sayana (Tropical)" : "Nirayana (Sidereal)"} · Jaimini karakas`
                      : `Whole-Sign Bhavas · ${tableHouseSystemName} cusps · SAV & KP sub-lords`}
                  </p>
                </div>
                <div role="tablist" aria-label="Planetary positions workspace" className="flex shrink-0 rounded-lg bg-muted p-1">
                  <button
                    id="planetary-planets-tab"
                    type="button"
                    role="tab"
                    aria-selected={positionWorkspaceTab === "planets"}
                    aria-controls="planetary-workspace-panel"
                    onClick={() => startWorkspaceTransition(() => setPositionWorkspaceTab("planets"))}
                    className={`min-h-11 rounded-md px-3 py-1.5 text-xs sm:min-h-8 ${positionWorkspaceTab === "planets" ? "bg-card font-semibold text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    Planets
                  </button>
                  <button
                    id="planetary-houses-tab"
                    type="button"
                    role="tab"
                    aria-selected={positionWorkspaceTab === "houses"}
                    aria-controls="planetary-workspace-panel"
                    onClick={() => startWorkspaceTransition(() => setPositionWorkspaceTab("houses"))}
                    className={`min-h-11 rounded-md px-3 py-1.5 text-xs sm:min-h-8 ${positionWorkspaceTab === "houses" ? "bg-card font-semibold text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    Houses <span className="ml-1 text-[10px] opacity-70">12</span>
                  </button>
                </div>
              </div>
              <div className="flex min-w-0 max-w-full flex-wrap items-center justify-end gap-2">
                {positionWorkspaceTab === "planets" && (
                  <>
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
                  </>
                )}
                <div role="group" aria-label="Longitude display format" className="flex rounded-lg bg-muted p-1">
                  {([["dms", false], ["decimal", true]] as const).map(([label, decimal]) => <button key={label} type="button" aria-pressed={decimalDegrees === decimal} onClick={() => setDecimalDegrees(decimal)} className={`rounded-md px-2 py-1.5 text-xs ${decimalDegrees === decimal ? "bg-card font-semibold text-foreground shadow-sm" : "text-muted-foreground"}`}>{label === "dms" ? "DMS" : "Decimal"}</button>)}
                </div>
              </div>
            </div>
            <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
              <div id="planetary-workspace-panel" role="tabpanel" aria-labelledby={positionWorkspaceTab === "planets" ? "planetary-planets-tab" : "planetary-houses-tab"} aria-busy={isWorkspaceTransitionPending}>
                {positionWorkspaceTab === "planets" ? (
                  tableData
                    ? tableData.input.zodiacMode === "tropical"
                      ? <TropicalPlanetTable data={tableData} rows={[tableData.ascendant, ...(tableData.mc ? [{ ...tableData.mc, name: "MC", id: "tropical-mc" }] : []), ...tableData.planets.filter((planet) => chartPlanetVisible(planet, viewPreferences)), ...tableData.points.filter((point) => chartPointVisible(point, viewPreferences))]} />
                      : <PlanetTable data={tableData} decimal={decimalDegrees} language={language} preferences={viewPreferences} nodeType={nodeType} interceptedSigns={tableInterceptedSigns} houseSystem={houseSystem} referenceSignIndex={tableReferenceSignIndex} />
                    : <div className="grid h-60 place-items-center text-xs text-muted-foreground">{displayLoading ? <span className="inline-flex items-center gap-2"><LoaderCircle className="size-4 animate-spin text-primary" /> Calculating positions</span> : "No planetary data"}</div>
                ) : tableData ? (
                  <HouseAnalysisTable
                    data={tableData}
                    decimal={decimalDegrees}
                    houseSystem={houseSystem}
                    referenceSign={tableReferenceSignIndex}
                    referenceHouse={primaryReferenceHouseNumber}
                    interceptedSigns={tableInterceptedSigns}
                  />
                ) : <div className="grid h-60 place-items-center text-xs text-muted-foreground">{displayLoading ? "Preparing house analysis…" : "No planetary data"}</div>}
              </div>
            </div>
            {houseSystem === "carter" && (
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
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#2A211E]/85 p-3 sm:p-6" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setChartMaximized(null);
        }}>
          <section role="dialog" aria-modal="true" aria-labelledby="maximized-chart-title" className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[min(96vw,1100px)] flex-col rounded-2xl border border-border bg-card p-3 shadow-2xl sm:max-h-[calc(100dvh-3rem)] sm:p-5">
            <header className="mb-2 flex items-center justify-between gap-3">
              <div><h2 id="maximized-chart-title" className="text-sm font-semibold">{chartMaximized === "primary" ? `D1 ${chartMode === "transit" ? "Transit" : "Birth"} · ${referenceLabel}` : `${auxiliaryChartTitle} · ${auxiliaryReferenceLabel}`}</h2><p className="text-xs text-muted-foreground">{chartMode === "transit" ? `${currentTransitLabel} · ${profile.city}` : `${activeBirthProfile.name} · ${formatBirthDate(activeBirthProfile.date)} · ${activeBirthProfile.city}`}</p></div>
              <button type="button" onClick={() => setChartMaximized(null)} aria-label="Close maximized chart" className="grid size-9 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"><Minimize2 className="size-4" /></button>
            </header>
            <div className="min-h-0 flex-1 overflow-auto rounded-xl border border-border bg-muted p-2">
              {chartMaximized === "primary"
                ? primaryChartData && primaryChartAscendant
                  ? <div className="relative mx-auto flex aspect-square w-full max-w-[min(100%,calc(100dvh_-_11rem))] items-center [&>div]:!w-full [&>div]:!max-w-none [&>svg]:!max-w-none"><SvgChart expandable={false} style={chartStyle} ascendant={primaryChartAscendant} planets={primaryChartData.planets} points={primaryChartData.points} houseCusps={primaryChartCusps} varga={1} referenceHouse={primaryReferenceHouseNumber} overlay={chartMode === "birth" && overlayTransits ? transitData?.planets : undefined} showTransitLabels={chartMode === "transit" && overlayTransits} transitRingActive={overlayTransits} sharedNorthViewBox={sharedNorthViewBox} language={primaryChartLanguage} preferences={primaryChartPreferences} /></div>
                  : <div role={primaryChartError ? "alert" : "status"} className="grid min-h-[50vh] place-items-center px-6 text-center text-sm text-muted-foreground">{primaryChartError ?? (primaryChartLoading ? "Calculating chart…" : "Chart is unavailable.")}</div>
                : auxiliaryAscendant && auxiliaryPlanets
                  ? <div className="relative mx-auto flex aspect-square w-full max-w-[min(100%,calc(100dvh_-_11rem))] items-center [&>div]:!w-full [&>div]:!max-w-none [&>svg]:!max-w-none"><SvgChart expandable={false} style={chartStyle} ascendant={auxiliaryAscendant} planets={auxiliaryPlanets} points={auxiliaryPoints ?? []} houseCusps={auxiliaryCusps ?? []} varga={auxiliaryVarga} houseBasedPlacement={isBhavaChalitChart} referenceHouse={auxiliaryReferenceHouseNumber} referencePosition={auxiliaryReferencePosition} overlay={auxiliaryType === "divisional" && chartMode === "birth" && overlayTransits ? transitData?.planets : undefined} showTransitLabels={auxiliaryType === "divisional" && chartMode === "transit" && overlayTransits} transitRingActive={auxiliaryType === "divisional" && overlayTransits} sharedNorthViewBox={auxiliaryType === "divisional" ? sharedNorthViewBox : undefined} language={language} preferences={viewPreferences} /></div>
                  : <div role="status" className="grid min-h-[50vh] place-items-center px-6 text-center text-sm text-muted-foreground">{displayLoading ? "Preparing chart view…" : "Chart is unavailable."}</div>}
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"><span>{chartMaximized === "primary" ? chartStyle === "bhava" ? `Bhava Cusps · ${CUSP_SYSTEM_LABELS[cuspSystem]}` : chartStyle === "placidus" ? "Placidus · Ascendant at 9 o’clock · MC above IC" : `${chartStyle} · D1 Rasi` : `${auxiliaryChartTitle} · ${auxiliaryReferenceLabel} reference`}</span><span>{chartMode === "transit" ? "Current transit placements" : overlayTransits ? "Violet placements are current transits" : "Birth chart placements"}</span></div>
          </section>
        </div>
      )}
    </div>
  );
}
