// Triplicity (element) × quadruplicity (modality) distribution of the chart bodies.
export const ELEMENTS = ["Fire", "Earth", "Air", "Water"] as const;
export const MODALITIES = ["Cardinal", "Fixed", "Mutable"] as const;
export type Element = (typeof ELEMENTS)[number];
export type Modality = (typeof MODALITIES)[number];

export const GLYPH: Record<string, string> = {
  Sun: "☉", Moon: "☽", Mercury: "☿", Venus: "♀", Mars: "♂", Jupiter: "♃", Saturn: "♄",
  Uranus: "♅", Neptune: "♆", Pluto: "♇", "True Node": "☊", Rahu: "☊", ASC: "AC", MC: "MC",
};

const norm = (x: number) => ((x % 360) + 360) % 360;
export const elementOf = (lon: number): Element => ELEMENTS[Math.floor(norm(lon) / 30) % 4];
export const modalityOf = (lon: number): Modality => MODALITIES[Math.floor(norm(lon) / 30) % 3];

export type ElementGrid = {
  cells: Record<Element, Record<Modality, string[]>>;
  elementCount: Record<Element, number>;
  modalityCount: Record<Modality, number>;
  dominantElement: Element[];
  dominantModality: Modality[];
  missingElement: Element[];
};

export function elementGrid(bodies: Array<{ name: string; longitude: number }>): ElementGrid {
  const cells = Object.fromEntries(ELEMENTS.map((e) => [e, Object.fromEntries(MODALITIES.map((m) => [m, [] as string[]]))])) as ElementGrid["cells"];
  const elementCount = Object.fromEntries(ELEMENTS.map((e) => [e, 0])) as Record<Element, number>;
  const modalityCount = Object.fromEntries(MODALITIES.map((m) => [m, 0])) as Record<Modality, number>;
  for (const b of bodies) {
    const e = elementOf(b.longitude), m = modalityOf(b.longitude);
    cells[e][m].push(b.name);
    elementCount[e] += 1; modalityCount[m] += 1;
  }
  const maxE = Math.max(...Object.values(elementCount)), maxM = Math.max(...Object.values(modalityCount));
  return {
    cells, elementCount, modalityCount,
    dominantElement: ELEMENTS.filter((e) => elementCount[e] === maxE && maxE > 0),
    dominantModality: MODALITIES.filter((m) => modalityCount[m] === maxM && maxM > 0),
    missingElement: ELEMENTS.filter((e) => elementCount[e] === 0),
  };
}

export const ELEMENT_MEANING: Record<Element, string> = {
  Fire: "enthusiasm, initiative and drive",
  Earth: "practicality, stability and results",
  Air: "ideas, communication and relationships",
  Water: "feeling, intuition and care",
};
export const MODALITY_MEANING: Record<Modality, string> = {
  Cardinal: "starts things and takes the lead",
  Fixed: "persists, holds on and completes",
  Mutable: "adapts, learns and adjusts",
};
