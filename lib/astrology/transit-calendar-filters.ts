export type TransitPlanetFilter = "all" | "major" | "inner" | "retrograde-combust";

const MAJOR_PLANETS = new Set(["Saturn", "Jupiter", "Rahu", "Ketu"]);
const INNER_PLANETS = new Set(["Sun", "Mars", "Mercury", "Venus"]);
const OUTER_PLANETS = new Set(["Uranus", "Neptune", "Pluto"]);

export function shouldShowTransitPlanet(
  planet: string,
  filter: TransitPlanetFilter,
  showOuterPlanets: boolean,
) {
  if (!showOuterPlanets && OUTER_PLANETS.has(planet)) return false;
  if (filter === "major") return MAJOR_PLANETS.has(planet);
  if (filter === "inner") return INNER_PLANETS.has(planet);
  return true;
}

export function shouldShowTransitEvent(
  event: { planet: string; type: "ingress" | "retrograde"; retrograde?: boolean; combust: boolean },
  filter: TransitPlanetFilter,
  showOuterPlanets: boolean,
) {
  if (!shouldShowTransitPlanet(event.planet, filter, showOuterPlanets)) return false;
  return filter !== "retrograde-combust" || (event.type === "retrograde" && event.retrograde === true) || event.combust;
}

export function shouldShowTransitPeriod(
  period: { planet: string; kind: "retrograde" | "combust" },
  filter: TransitPlanetFilter,
  showOuterPlanets: boolean,
) {
  if (!shouldShowTransitPlanet(period.planet, filter, showOuterPlanets)) return false;
  return filter !== "retrograde-combust" || period.kind === "retrograde" || period.kind === "combust";
}

export function formatNatalActivation(
  destinationSign: number,
  natalPlanets: Array<{ name: string; symbol: string; sign: number }>,
) {
  const occupants = natalPlanets.filter((planet) => planet.sign === destinationSign);
  if (!occupants.length) return null;
  const symbols = occupants.map((planet) => planet.symbol || planet.name.slice(0, 2));
  const names = occupants.map((planet) => planet.name);
  return {
    symbols,
    label: `Natal ${symbols.join(", ")}`,
    title: `This ingress activates ${names.join(", ")} in this natal sign.`,
  };
}
