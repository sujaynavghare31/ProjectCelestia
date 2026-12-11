export const DRISHTI_GRAHAS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"] as const;

export function grahaDrishtiDistances(name: string, includeNodeAspects = false) {
  if (name === "Mars") return [4, 7, 8];
  if (name === "Jupiter") return [5, 7, 9];
  if (name === "Saturn") return [3, 7, 10];
  if ((name === "Rahu" || name === "Ketu") && includeNodeAspects) return [5, 7, 9];
  if (name === "Rahu" || name === "Ketu") return [];
  return [7];
}
