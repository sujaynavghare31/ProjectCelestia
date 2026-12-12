import type { CelestialLanguage, PlanetPosition, ViewPreferences } from "@/lib/kundali-types";
import { formatPlanetDegree, planetChartDisplayName, signName } from "@/lib/astrology/localization";
import { CUSP_SIGNS } from "@/lib/astrology/cusp-labels";
import { northHouseBoundsAtY, northLabelFitsHouse } from "@/lib/astrology/north-chart-layout";
import { vargaPosition, vargaSignOf, type VargaKey } from "@/src/lib/vargas/engine";
import type { ArudhaPada } from "@/lib/astrology/arudha-padas";

export const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
export function degreeToDms(value: number) {
  const totalSeconds = Math.round(value * 3600);
  const degrees = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(degrees).padStart(2, "0")}° ${String(minutes).padStart(2, "0")}' ${String(seconds).padStart(2, "0")}"`;
}

export function declinationToDms(value: number) {
  const hemisphere = value < 0 ? "S" : "N";
  return `${degreeToDms(Math.abs(value))} ${hemisphere}`;
}

export function normalizeSign(sign: number) {
  return ((sign % 12) + 12) % 12;
}

export function normalizeDegrees(degrees: number) {
  return ((degrees % 360) + 360) % 360;
}

export function planetAtLongitude(position: PlanetPosition, longitude: number): PlanetPosition {
  const normalized = normalizeDegrees(longitude);
  const sign = Math.floor(normalized / 30);
  return {
    ...position,
    longitude: normalized,
    sign,
    signName: CUSP_SIGNS[sign],
    degree: normalized - sign * 30,
  };
}

export const PLANET_GLYPHS: Record<string, string> = {
  Sun: "☉", Moon: "☽", Mars: "♂", Mercury: "☿", Jupiter: "♃", Venus: "♀",
  Saturn: "♄", Rahu: "☊", Ketu: "☋", Uranus: "♅", Neptune: "♆", Pluto: "♇",
  Ascendant: "ASC", Chiron: "⚷", Lilith: "⚸", "Part of Fortune": "⊗",
};
export const SIGN_GLYPHS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];

export function planetChartLabelParts(
  planet: PlanetPosition,
  language: CelestialLanguage,
  useIcons: boolean,
  degree = planet.degree,
  prefix = "",
) {
  const name = planetChartDisplayName(planet.name, language, useIcons, PLANET_GLYPHS[planet.name] ?? planet.symbol, planet.name);
  return {
    code: `${prefix}${name}`,
    degreeText: formatPlanetDegree(degree),
    isRetrograde: planet.motion === "R",
  };
}

export function planetChartCombustMarker(code: string, isCombust: boolean) {
  return isCombust ? `${code}ᶜ` : code;
}

function signDisplay(sign: number, language: CelestialLanguage, useIcons: boolean) {
  return useIcons ? SIGN_GLYPHS[sign] : signName(SIGNS[sign], language);
}

export function chartSignDisplay(sign: number, language: CelestialLanguage, preferences: ViewPreferences) {
  if (!preferences.showSignNumbers) return signDisplay(sign, language, preferences.useSignIcons);
  return preferences.useSignIcons ? `${SIGN_GLYPHS[sign]} ${sign + 1}` : String(sign + 1);
}

export function signFillClass(sign: number) {
  const classes = [
    "fill-rose-50/70 dark:fill-rose-950/25",
    "fill-amber-50/80 dark:fill-amber-950/25",
    "fill-sky-50/80 dark:fill-sky-950/25",
    "fill-cyan-50/75 dark:fill-cyan-950/25",
  ];
  return classes[sign % 4];
}

export function signHtmlFillClass(sign: number) {
  const classes = [
    "bg-rose-50/90 dark:bg-rose-950/30",
    "bg-amber-50/90 dark:bg-amber-950/25",
    "bg-sky-50/90 dark:bg-sky-950/25",
    "bg-cyan-50/90 dark:bg-cyan-950/25",
  ];
  return classes[sign % 4];
}

export function signSvgFill(sign: number) {
  const colors = ["#fff1f2", "#fffbeb", "#e0f2fe", "#ecfeff"];
  return colors[sign % 4];
}

export function formatBirthDate(date: string) {
  const [year, month, day] = date.split("-");
  return year && month && day ? `${day}/${month}/${year}` : "";
}

export function formatBtrTime(time: string) {
  const [hours, minutes, seconds] = time.split(":").map(Number);
  if (![hours, minutes, seconds].every(Number.isFinite)) return "—";
  const hour12 = hours % 12 || 12;
  return `${String(hour12).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")} ${hours >= 12 ? "PM" : "AM"}`;
}

export function getBirthTithiNumber(planets: PlanetPosition[]) {
  const sun = planets.find((planet) => planet.name === "Sun");
  const moon = planets.find((planet) => planet.name === "Moon");
  if (!sun || !moon) return null;
  const elongation = ((moon.longitude - sun.longitude) % 360 + 360) % 360;
  return Math.floor(elongation / 12) + 1;
}

export function getVargaSign(position: PlanetPosition, varga: VargaKey | number) {
  if (varga === 1 || varga === "D1") return position.sign;
  return vargaSignOf(position.longitude, varga);
}

export function getVargaDegree(position: PlanetPosition, varga: VargaKey | number) {
  return vargaPosition(position.longitude, varga).degree;
}

export function getSignHouse(sign: number, ascendantSign: number) {
  return normalizeSign(sign - ascendantSign) + 1;
}

export function getReferenceHouse(reference: string, planets: PlanetPosition[] = []) {
  if (reference === "Ascendant") return 1;
  const referencePlanet = planets.find((planet) => planet.name === reference);
  if (referencePlanet) return referencePlanet.house;
  const houseNumber = reference.startsWith("house:") ? Number(reference.slice("house:".length)) : Number.NaN;
  return Number.isInteger(houseNumber) && houseNumber >= 1 && houseNumber <= 12 ? houseNumber : 1;
}

export function chartPlanetVisible(planet: PlanetPosition, preferences: ViewPreferences) {
  if (["Uranus", "Neptune", "Pluto"].includes(planet.name) && !preferences.showOuterPlanets) return false;
  if (["Chiron", "Lilith"].includes(planet.name) && !preferences.showAsteroids) return false;
  return true;
}

export function chartPointVisible(point: PlanetPosition, preferences: ViewPreferences) {
  if ((point as { isPoint?: boolean }).isPoint) return true; // asteroids picked by the user
  if (point.name === "Part of Fortune") return preferences.showFortune;
  if (point.name === "Mandi" || point.name === "Gulika") return preferences.showUpagrahas;
  if (point.name === "Chiron" || point.name === "Lilith") return preferences.showAsteroids;
  return true;
}

export function arudhaPadaLabels(padas: ArudhaPada[], signIndex: number) {
  return padas.filter((pada) => pada.signIndex === signIndex);
}

export function northArudhaRows(house: number, padas: ArudhaPada[]) {
  const rowPositions: Record<number, number[]> = {
    1: [170, 182],
    2: [70],
    3: [138, 150, 162, 174],
    4: [200],
    5: [226, 238, 250, 262],
    6: [329],
    7: [230, 218],
    8: [329],
    9: [262, 250, 238, 226],
    10: [200],
    11: [162, 150, 138, 126],
    12: [70],
  };
  const rows: { labels: ArudhaPada[]; x: number; y: number; width: number }[] = [];
  let pending = [...padas];

  for (const y of rowPositions[house] ?? []) {
    if (pending.length === 0) break;
    const bounds = northHouseBoundsAtY(house, y);
    if (!bounds) continue;
    const x = house === 4 ? 172
      : house === 6 ? 108.5
        : house === 8 ? 291.5
          : house === 10 ? 228
            : (bounds[0] + bounds[1]) / 2;
    const labels: ArudhaPada[] = [];
    while (pending.length > 0) {
      const nextLabel = pending[0];
      if (!nextLabel) break;
      const candidate = [...labels, nextLabel];
      const width = candidate.reduce((sum, pada, index) => sum + pada.label.length * 8.5 * 0.54 + (index ? 3 : 0), 0);
      if (!northLabelFitsHouse(house, [x, y], width, 9, 1)) break;
      labels.push(nextLabel);
      pending.shift();
    }
    if (labels.length > 0) {
      const width = labels.reduce((sum, pada, index) => sum + pada.label.length * 8.5 * 0.54 + (index ? 3 : 0), 0);
      rows.push({ labels, x, y, width });
    }
  }

  return rows;
}
