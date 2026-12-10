import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  readAnalysisPreferences,
  writeAnalysisPreferences,
  type AnalysisPreferences,
} from "./analysis-preferences";

const fallback: AnalysisPreferences = {
  houseSystem: "equal",
  carterZodiac: "nirayanaA",
  chartStyle: "diamond",
  cuspSystem: "equal",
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
  showArudhaPadas: false,
  arudhaPadaMode: "all",
};

let storedValue: string | null;
const localStorageMock = {
  getItem: vi.fn(() => storedValue),
  setItem: vi.fn((_key: string, value: string) => {
    storedValue = value;
  }),
};

beforeEach(() => {
  storedValue = null;
  localStorageMock.getItem.mockClear();
  localStorageMock.setItem.mockClear();
  vi.stubGlobal("window", { localStorage: localStorageMock });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("analysis preference defaults migration", () => {
  it("migrates legacy Sidereal Placidus defaults for both house and Bhava cusps", () => {
    storedValue = JSON.stringify({ houseSystem: "placidus", cuspSystem: "placidus" });

    expect(readAnalysisPreferences(fallback, "sidereal")).toMatchObject({
      houseSystem: "equal",
      cuspSystem: "equal",
    });
  });

  it("preserves manual Placidus selections saved with the current defaults version", () => {
    storedValue = JSON.stringify({
      defaultsVersion: 2,
      houseSystem: "placidus",
      cuspSystem: "placidus",
    });

    expect(readAnalysisPreferences(fallback, "sidereal")).toMatchObject({
      houseSystem: "placidus",
      cuspSystem: "placidus",
    });
  });

  it("keeps the previous Placidus defaults in Tropical mode", () => {
    storedValue = JSON.stringify({ houseSystem: "placidus", cuspSystem: "placidus" });

    expect(readAnalysisPreferences(fallback, "tropical")).toMatchObject({
      houseSystem: "placidus",
      cuspSystem: "placidus",
    });
  });

  it("writes the current defaults version with saved preferences", () => {
    writeAnalysisPreferences(fallback);

    expect(JSON.parse(storedValue ?? "{}")).toMatchObject({ defaultsVersion: 2 });
  });
});
