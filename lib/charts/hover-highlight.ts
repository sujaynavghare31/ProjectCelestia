export const PLANET_HOVER_CODES: Record<string, string> = {
  Ascendant: "As",
  Sun: "Su",
  Moon: "Mo",
  Mars: "Ma",
  Mercury: "Me",
  Jupiter: "Ju",
  Venus: "Ve",
  Saturn: "Sa",
  Rahu: "Ra",
  Ketu: "Ke",
  Uranus: "Ur",
  Neptune: "Ne",
  Pluto: "Pl",
  Chiron: "Ch",
  Pholus: "Ph",
  Ceres: "Ce",
  Pallas: "Pa",
  Juno: "Jn",
  Vesta: "Vs",
};

export function normalizePlanetHoverCode(name: string): string {
  return PLANET_HOVER_CODES[name] ?? name;
}

export function setHoveredPlanetHighlight(name: string | null) {
  const workspace = document.querySelector<HTMLElement>("[data-core-dashboard-workspace]");
  if (!workspace) return;
  if (name === null) {
    workspace.removeAttribute("data-hovered-planet");
  } else {
    workspace.setAttribute("data-hovered-planet", normalizePlanetHoverCode(name));
  }
}

