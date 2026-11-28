import {
  MODE_LABELS,
  PLANET_ORDER,
  SHORT,
  activatedOnly,
  midpointReport,
  sortByDial,
  type MidpointReportInput,
} from "./engines/midpoints";
import type { MidpointPreferences } from "@/lib/kundali-types";
import type { EphemerisResponse } from "@/lib/kundali-types";

type MidpointChartSource = {
  input: Pick<EphemerisResponse["input"], "zodiacMode">;
  planets: EphemerisResponse["planets"];
  ascendant: EphemerisResponse["ascendant"];
  mc: EphemerisResponse["mc"];
  houseCusps: EphemerisResponse["houseCusps"];
  points?: EphemerisResponse["points"];
};

export function createMidpointReport(data: MidpointChartSource | null, preferences: MidpointPreferences) {
  if (!data || data.input.zodiacMode === "tropical") return null;

  const planets: NonNullable<MidpointReportInput["planets"]> = {};
  for (const name of PLANET_ORDER) {
    if (name === "Ketu") continue;
    const position = data.planets.find((planet) => planet.name === name);
    if (!position) throw new Error(`The chart is missing ${name}, required for midpoint analysis.`);
    planets[name] = { longitude: position.longitude, speed: position.speed };
  }

  return midpointReport({
    planets,
    ascendant: data.ascendant.longitude,
    mc: data.mc.longitude,
    cusps: data.houseCusps.map(({ longitude }) => longitude),
    usePairs: { Ketu: preferences.includeKetu },
    cuspReceivers: preferences.cuspReceivers,
    cuspPairs: preferences.cuspPairs ?? false,
    extraPoints: preferences.includeAsteroids
      ? [...data.planets.filter((planet) => !(PLANET_ORDER as readonly string[]).includes(planet.name)), ...(data.points ?? [])]
        .filter((planet, index, list) => list.findIndex((other) => other.name === planet.name) === index)
        .map((planet) => ({ name: planet.name, short: planet.symbol && planet.symbol.length <= 3 ? planet.symbol : planet.name.slice(0, 3), longitude: planet.longitude, speed: planet.speed }))
      : [],
    settings: {
      mode: preferences.mode,
      orbConjOpp: preferences.orbConjOpp,
      orbSquare: preferences.orbSquare,
      orbSemi: preferences.orbSemi,
    },
  });
}

export type MidpointChartReport = NonNullable<ReturnType<typeof createMidpointReport>>;

export function visibleMidpointRows(report: MidpointChartReport, preferences: MidpointPreferences) {
  const rows = preferences.dialSort ? sortByDial(report.midpoints) : report.midpoints.filter(({ active }) => active);
  const filteredRows = preferences.onlyActivated ? activatedOnly(rows) : rows;
  if (preferences.planetFilter === "all") return filteredRows;
  const short = preferences.planetFilter === "Ascendant"
    ? "As"
    : SHORT[preferences.planetFilter] ?? preferences.planetFilter;
  return filteredRows.filter((row) =>
    row.a === short
    || row.b === short
    || row.activations.some(({ receiver }) => receiver === short),
  );
}

export function visibleMidpointTrees(report: MidpointChartReport, showAll: boolean) {
  return showAll ? report.trees : report.trees.filter(({ count }) => count > 0);
}

export const MIDPOINT_MODE_LABELS = MODE_LABELS;
