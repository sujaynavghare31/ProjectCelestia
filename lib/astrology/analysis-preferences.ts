import { PLANET_ORDER } from "./engines/midpoints";
import type { MidpointMode } from "./engines/midpoints";
import type { ArudhaPadaMode, CarterZodiac, ChartStyle, CuspSystem, HouseSystem, MidpointPreferences, ZodiacMode } from "@/lib/kundali-types";

const STORAGE_KEY = "celestia-analysis-preferences";
const DEFAULTS_VERSION = 2;
const MIDPOINT_MODES: MidpointMode[] = ["conjunction", "conjOpp", "hard", "hard45"];
const CUSP_RECEIVERS: MidpointPreferences["cuspReceivers"][] = ["axes", "all", "none"];

export interface AnalysisPreferences {
  houseSystem: HouseSystem;
  carterZodiac: CarterZodiac;
  chartStyle: ChartStyle;
  cuspSystem: CuspSystem;
  midpointPreferences: MidpointPreferences;
  showArudhaPadas: boolean;
  arudhaPadaMode: ArudhaPadaMode;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readMidpointPreferences(value: unknown, fallback: MidpointPreferences): MidpointPreferences {
  if (!isRecord(value)) return fallback;
  const validPlanetFilters = ["all", "Ascendant", "MC", ...PLANET_ORDER];
  const isOrb = (orb: unknown): orb is number => typeof orb === "number" && Number.isFinite(orb) && orb >= 0 && orb <= 30;
  return {
    mode: MIDPOINT_MODES.includes(value.mode as MidpointMode) ? value.mode as MidpointMode : fallback.mode,
    orbConjOpp: isOrb(value.orbConjOpp) ? value.orbConjOpp : fallback.orbConjOpp,
    orbSquare: isOrb(value.orbSquare) ? value.orbSquare : fallback.orbSquare,
    orbSemi: isOrb(value.orbSemi) ? value.orbSemi : fallback.orbSemi,
    cuspReceivers: CUSP_RECEIVERS.includes(value.cuspReceivers as MidpointPreferences["cuspReceivers"])
      ? value.cuspReceivers as MidpointPreferences["cuspReceivers"]
      : fallback.cuspReceivers,
    includeKetu: typeof value.includeKetu === "boolean" ? value.includeKetu : fallback.includeKetu,
    cuspPairs: typeof value.cuspPairs === "boolean" ? value.cuspPairs : fallback.cuspPairs ?? false,
    includeAsteroids: typeof value.includeAsteroids === "boolean" ? value.includeAsteroids : fallback.includeAsteroids ?? false,
    onlyActivated: typeof value.onlyActivated === "boolean" ? value.onlyActivated : fallback.onlyActivated,
    dialSort: typeof value.dialSort === "boolean" ? value.dialSort : fallback.dialSort,
    planetFilter: typeof value.planetFilter === "string" && validPlanetFilters.includes(value.planetFilter)
      ? value.planetFilter
      : fallback.planetFilter,
    showAllTrees: typeof value.showAllTrees === "boolean" ? value.showAllTrees : fallback.showAllTrees,
  };
}

export function readAnalysisPreferences(fallback: AnalysisPreferences, zodiacMode: ZodiacMode): AnalysisPreferences | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    const parsed: unknown = JSON.parse(stored);
    if (!isRecord(parsed)) throw new Error("Stored analysis preferences must be an object.");
    const hasCurrentDefaults = typeof parsed.defaultsVersion === "number" && parsed.defaultsVersion >= DEFAULTS_VERSION;
    const migrateLegacySiderealDefaults = !hasCurrentDefaults && zodiacMode === "sidereal";
    const savedHouseSystem = ["placidus", "carter", "equal"].includes(parsed.houseSystem as string)
      ? parsed.houseSystem as HouseSystem
      : fallback.houseSystem;
    const savedCuspSystem = ["placidus", "kp", "sripati", "equal", "carter"].includes(parsed.cuspSystem as string)
      ? parsed.cuspSystem as CuspSystem
      : fallback.cuspSystem;
    return {
      houseSystem: migrateLegacySiderealDefaults && savedHouseSystem === "placidus" ? "equal" : savedHouseSystem,
      carterZodiac: parsed.carterZodiac === "sayana" || parsed.carterZodiac === "nirayanaA" || parsed.carterZodiac === "nirayanaB"
        ? parsed.carterZodiac
        : fallback.carterZodiac,
      chartStyle: ["diamond", "south", "east", "placidus", "bhava"].includes(parsed.chartStyle as string)
        ? parsed.chartStyle as ChartStyle
        : fallback.chartStyle,
      cuspSystem: migrateLegacySiderealDefaults && savedCuspSystem === "placidus" ? "equal" : savedCuspSystem,
      midpointPreferences: readMidpointPreferences(parsed.midpointPreferences, fallback.midpointPreferences),
      showArudhaPadas: typeof parsed.showArudhaPadas === "boolean" ? parsed.showArudhaPadas : fallback.showArudhaPadas,
      arudhaPadaMode: parsed.arudhaPadaMode === "all" || parsed.arudhaPadaMode === "al_ul_only"
        ? parsed.arudhaPadaMode
        : fallback.arudhaPadaMode,
    };
  } catch (error) {
    console.error("[kundali] Unable to read saved analysis preferences.", error);
    return null;
  }
}

export function writeAnalysisPreferences(preferences: AnalysisPreferences): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...preferences, defaultsVersion: DEFAULTS_VERSION }));
  } catch (error) {
    console.error("[kundali] Unable to save analysis preferences.", error);
  }
}
