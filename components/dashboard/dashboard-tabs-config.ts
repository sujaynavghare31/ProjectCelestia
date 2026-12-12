import { DASHBOARD_PATHS } from "@/lib/seo/routes";

export type DashboardTab =
  | "core"
  | "my"
  | "nadi"
  | "kp"
  | "jaimini"
  | "returns"
  | "dasha"
  | "aspects"
  | "midpoints"
  | "ashtakavarga"
  | "medical"
  | "transit-calendar"
  | "jamakkol"
  | "vedic-horary"
  | "vargas"
  | "yuddha"
  | "sphuta"
  | "sbc"
  | "solar-arc"
  | "secondary-progression";

export type DashaSystem = "vimshottari" | "chara" | "ashtottari" | "yogini" | "kalachakra";
export type DashaSeed = "moon" | "ascendant" | "sun" | "ascendant-lord";
export const STRENGTH_SUBTABS = [
  ["ashtakavarga", "Ashtakavarga"],
  ["shadbala", "Shadbala"],
  ["vimshopaka", "Vimshopaka"],
  ["bhavabala", "Bhava bala"],
  ["dignities", "Essential dignities"],
  ["yogas", "Yogas"],
  ["upagrahas", "Upagrahas"],
  ["residential", "Residential Strength"],
] as const;
export type StrengthSubtab = (typeof STRENGTH_SUBTABS)[number][0];

export const DASHBOARD_TABS: Array<{ id: DashboardTab; label: string }> = [
  { id: "core", label: "Core Dashboard" },
  { id: "dasha", label: "Dasha Systems" },
  { id: "vargas", label: "Vargas" },
  { id: "ashtakavarga", label: "Ashtakavarga & Strength" },
  { id: "transit-calendar", label: "Transit Calendar" },
  { id: "aspects", label: "Drishti & Aspects" },
  { id: "medical", label: "Prediction" },
  { id: "kp", label: "KP Astrology" },
  { id: "jaimini", label: "Jaimini" },
  { id: "returns", label: "Returns" },
  { id: "secondary-progression", label: "Secondary Progression" },
  { id: "nadi", label: "Nadi & BTR" },
  { id: "vedic-horary", label: "Vedic Horary (Prashna)" },
  { id: "sphuta", label: "Sphutas" },
  { id: "sbc", label: "Sarvatobhadra" },
  { id: "yuddha", label: "Graha Yuddha" },
  { id: "midpoints", label: "Midpoints" },
  { id: "solar-arc", label: "Progression (Solar Arc)" },
];

const PRIMARY_DASHBOARD_TAB_IDS = new Set<DashboardTab>([
  "core",
  "dasha",
  "vargas",
  "ashtakavarga",
  "transit-calendar",
  "kp",
  "jaimini",
  "returns",
]);

export const PRIMARY_DASHBOARD_TABS = DASHBOARD_TABS.filter(({ id }) =>
  PRIMARY_DASHBOARD_TAB_IDS.has(id),
);

export const ADVANCED_ANALYSIS_GROUPS: Array<{
  title: string;
  tabs: Array<{ id: DashboardTab; subtitle: string }>;
}> = [
  {
    title: "Deep Chart & Karmic Analysis",
    tabs: [
      { id: "aspects", subtitle: "Planetary & Rashi aspects" },
      { id: "medical", subtitle: "Synthesis & transit triggers" },
      { id: "sphuta", subtitle: "Special mathematical points & Bhrigu Bindu" },
      { id: "yuddha", subtitle: "Planetary war analysis" },
      { id: "midpoints", subtitle: "Harmonics & midpoint trees" },
    ],
  },
  {
    title: "Timing, Prashna & Chakras",
    tabs: [
      { id: "nadi", subtitle: "Nadi links & rectification tools" },
      { id: "vedic-horary", subtitle: "Prashna chart analysis" },
      { id: "sbc", subtitle: "SBC chakra & vedha grid" },
      { id: "solar-arc", subtitle: "Solar arc progressions" },
      { id: "secondary-progression", subtitle: "Progressed and natal charts" },
    ],
  },
];

export function dashboardTabFromLocation(
  pathname: string,
  search: string,
): { tab: DashboardTab; replacementSearch: string | null } {
  const pathTab = Object.entries(DASHBOARD_PATHS).find(([, path]) => path === pathname.replace(/\/$/, ""))?.[0] as DashboardTab | undefined;
  const params = new URLSearchParams(search);
  if (pathTab && !params.get("tab")) return { tab: pathTab, replacementSearch: null };
  const rawValue = params.get("tab");
  if (rawValue === "16-kundlis" || rawValue === "shodashvarga") {
    params.set("tab", "vargas");
    const replacementSearch = `?${params.toString()}`;
    return { tab: "vargas", replacementSearch };
  }
  const value = params.get("tab");
  const tab = value === "jamakkol" || value === "my" || DASHBOARD_TABS.some(({ id }) => id === value)
    ? value as DashboardTab
    : "core";
  return { tab, replacementSearch: null };
}

export function createDashboardTabUrl(currentHref: string, nextTab: DashboardTab) {
  const url = new URL(currentHref);
  url.search = "";
  const cleanPath = DASHBOARD_PATHS[nextTab];
  if (cleanPath) url.pathname = cleanPath;
  else {
    url.pathname = "/kundali";
    url.searchParams.set("tab", nextTab);
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

export function retainRecentTabs(visited: Set<DashboardTab>, selected: DashboardTab) {
  const recentSecondary = [...visited].filter((tab) => tab !== "core" && tab !== selected);
  const next = new Set<DashboardTab>(["core"]);
  const retained = selected === "core" ? recentSecondary.slice(-2) : recentSecondary.slice(-1);
  for (const tab of retained) next.add(tab);
  if (selected !== "core") next.add(selected);
  return next;
}
