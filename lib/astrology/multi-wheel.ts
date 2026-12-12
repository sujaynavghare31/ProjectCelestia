export type MultiWheelMode = "single" | "bi" | "tri";

export type PlacidusRingVisibility = { natal: boolean; progressed: boolean; transit: boolean };
export type PlacidusRingGeometry = {
  core: [number, number];
  natal: [number, number] | null;
  progressed: [number, number] | null;
  zodiac: [number, number];
  transit: [number, number] | null;
  angles: [number, number];
};

export const PLACIDUS_RING_COLORS = {
  natal: "#111827",
  progressed: "#dc2626",
  transit: "#7c3aed",
} as const;

export function getPlacidusRingGeometry(visible: PlacidusRingVisibility): PlacidusRingGeometry {
  return {
    core: [0, 120],
    natal: visible.natal ? visible.progressed ? [120, 220] : [140, 320] : null,
    progressed: visible.progressed ? [220, 310] : null,
    zodiac: [310, 370],
    transit: visible.transit ? [370, 470] : null,
    angles: [470, 500],
  };
}

export type RadialGeometry = {
  mode: MultiWheelMode;
  core: [number, number];
  ring1: [number, number];
  ring2: [number, number] | null;
  ring3: [number, number] | null;
  zodiac: [number, number];
  angles: [number, number];
};

export function getMultiWheelGeometry(mode: MultiWheelMode): RadialGeometry {
  if (mode === "single") {
    return { mode, core: [0, 40], ring1: [40, 80], ring2: null, ring3: null, zodiac: [80, 91], angles: [91, 100] };
  }
  if (mode === "bi") {
    return { mode, core: [0, 34], ring1: [34, 57], ring2: null, ring3: [57, 80], zodiac: [80, 91], angles: [91, 100] };
  }
  return { mode, core: [0, 28], ring1: [28, 47], ring2: [47, 64], ring3: [64, 81], zodiac: [81, 91], angles: [91, 100] };
}

export function normalizeLongitude(value: number): number {
  return ((value % 360) + 360) % 360;
}

export function angularDistance(first: number, second: number): number {
  const difference = Math.abs(normalizeLongitude(first) - normalizeLongitude(second));
  return Math.min(difference, 360 - difference);
}

export function spreadRingDegrees(longitudes: number[], minGap: number): number[] {
  if (!longitudes.length) return [];
  const sorted = longitudes
    .map((longitude, index) => ({ longitude: normalizeLongitude(longitude), index }))
    .sort((left, right) => left.longitude - right.longitude);
  const placements = sorted.map(({ longitude }) => longitude);
  if (placements.length === 1) return [placements[0]];

  const gap = Number.isFinite(minGap)
    ? Math.max(0, Math.min(minGap, 360 / placements.length))
    : 360 / placements.length;
  for (let iteration = 0; iteration < 128; iteration += 1) {
    let changed = false;
    for (let index = 0; index < placements.length; index += 1) {
      const nextIndex = (index + 1) % placements.length;
      const next = placements[nextIndex] + (nextIndex === 0 ? 360 : 0);
      const deficit = gap - (next - placements[index]);
      if (deficit <= 1e-6) continue;
      placements[index] -= deficit / 2;
      placements[nextIndex] += deficit / 2;
      changed = true;
    }
    if (!changed) break;
  }
  const result = new Array<number>(longitudes.length);
  sorted.forEach(({ index }, sortedIndex) => {
    result[index] = normalizeLongitude(placements[sortedIndex]);
  });
  return result;
}

export type CrossRingAspect = {
  fromName: string;
  toName: string;
  type: "Conjunction" | "Sextile" | "Square" | "Trine" | "Opposition";
  angle: number;
  orb: number;
  exact: boolean;
};

const MAJOR_ASPECTS = [
  { angle: 0, type: "Conjunction" as const, orb: 8 },
  { angle: 60, type: "Sextile" as const, orb: 5 },
  { angle: 90, type: "Square" as const, orb: 6 },
  { angle: 120, type: "Trine" as const, orb: 6 },
  { angle: 180, type: "Opposition" as const, orb: 8 },
];

export function crossRingAspects(
  fromBodies: Array<{ name: string; longitude: number }>,
  toBodies: Array<{ name: string; longitude: number }>,
): CrossRingAspect[] {
  const hits: CrossRingAspect[] = [];
  for (const from of fromBodies) {
    for (const to of toBodies) {
      const separation = angularDistance(from.longitude, to.longitude);
      let closest: (typeof MAJOR_ASPECTS)[number] | null = null;
      let smallestOrb = Number.POSITIVE_INFINITY;
      for (const aspect of MAJOR_ASPECTS) {
        const orb = Math.abs(separation - aspect.angle);
        if (orb <= aspect.orb && orb < smallestOrb) {
          closest = aspect;
          smallestOrb = orb;
        }
      }
      if (closest) {
        hits.push({
          fromName: from.name,
          toName: to.name,
          type: closest.type,
          angle: closest.angle,
          orb: smallestOrb,
          exact: smallestOrb <= 1,
        });
      }
    }
  }
  return hits.sort((left, right) => left.orb - right.orb);
}

export function grahaDrishtiDistances(name: string, includeNodes = false): number[] {
  if (name === "Mars") return [4, 7, 8];
  if (name === "Jupiter") return [5, 7, 9];
  if (name === "Saturn") return [3, 7, 10];
  if (includeNodes && (name === "Rahu" || name === "Ketu")) return [5, 7, 9];
  return [7];
}

export const CORE_9_GRAHAS = [
  "Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu",
] as const;

export function filterResidentialBodies(names: string[], includeOuterAndSpecial = false): string[] {
  const core = names.filter((name) => CORE_9_GRAHAS.includes(name as (typeof CORE_9_GRAHAS)[number]) || name === "Ascendant");
  if (!includeOuterAndSpecial) return core;
  const optional = new Set(["Uranus", "Neptune", "Pluto", "Gulika", "Mandi", "Part of Fortune", "Ascendant"]);
  return names.filter((name) => CORE_9_GRAHAS.includes(name as (typeof CORE_9_GRAHAS)[number]) || optional.has(name));
}

export type WheelPreset = "tri" | "bi" | "natal" | "progressed";

export function presetRingVisibility(preset: WheelPreset): { natal: boolean; progressed: boolean; transit: boolean } {
  if (preset === "natal") return { natal: true, progressed: false, transit: false };
  if (preset === "progressed") return { natal: false, progressed: true, transit: false };
  if (preset === "bi") return { natal: true, progressed: true, transit: false };
  return { natal: true, progressed: true, transit: true };
}
