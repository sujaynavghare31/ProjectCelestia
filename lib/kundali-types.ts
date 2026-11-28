export type NodeType = "true" | "mean";
export type ChartStyle = "diamond" | "south" | "east" | "placidus" | "bhava";
export type CuspSystem = "placidus" | "kp" | "sripati" | "equal" | "carter";
export type CelestialLanguage = "en" | "hi" | "mr" | "initials";
export type ZodiacMode = "sidereal" | "tropical";
export type HouseSystem = "placidus" | "carter" | "equal";
export type CarterZodiac = "sayana" | "nirayanaA" | "nirayanaB";
export type CuspLabelSignStyle = "short" | "full" | "number" | "hindi" | "glyph";
export type CuspLabelDegreeFormat = "dms" | "dm" | "decimal" | "compact";
export type CuspLabelStyle = "line" | "box";
export type ArudhaPadaMode = "all" | "al_ul_only";
export type EphemerisCalculationMode = "standard" | "kp";

export interface MidpointPreferences {
  mode: import("@/lib/astrology/engines/midpoints").MidpointMode;
  orbConjOpp: number;
  orbSquare: number;
  orbSemi: number;
  cuspReceivers: "axes" | "all" | "none";
  includeKetu: boolean;
  /** use house cusps inside midpoint pairs too */
  cuspPairs?: boolean;
  /** include asteroids / sensitive points (Chiron, Lilith, Fortune …) */
  includeAsteroids?: boolean;
  onlyActivated: boolean;
  dialSort: boolean;
  planetFilter: string;
  showAllTrees: boolean;
}

export interface ViewPreferences {
  showHouseLabels: boolean;
  showOuterPlanets: boolean;
  showAsteroids: boolean;
  showUpagrahas: boolean;
  showFortune: boolean;
  usePlanetIcons: boolean;
  useSignIcons: boolean;
  showEqualHouses: boolean;
  showSignDivisions: boolean;
  showSignNumbers: boolean;
  showBhavaCusps: boolean;
  showArudhaPadas: boolean;
  arudhaPadaMode: ArudhaPadaMode;
  cuspLabelSignStyle: CuspLabelSignStyle;
  cuspLabelDegreeFormat: CuspLabelDegreeFormat;
  cuspLabelStyle: CuspLabelStyle;
}

export interface ChartSettings {
  zodiacMode: ZodiacMode;
  ayanamsa: string;
  customAyanamsaDegrees: number;
  houseSystem: HouseSystem;
  carterZodiac: CarterZodiac;
  language: CelestialLanguage;
  viewPreferences: ViewPreferences;
}

export interface EphemerisRequest {
  date: string;
  time: string;
  lat: number;
  lng: number;
  timezone: string;
  ayanamsa: string;
  zodiacMode?: ZodiacMode;
  calculationMode?: EphemerisCalculationMode;
  kp?: boolean;
  customAyanamsaDegrees?: number;
  nodeType: NodeType;
  targetAge?: number;
  ageMode?: "completed" | "ongoing";
  dashaSeed?: "moon" | "ascendant" | "sun";
  avasthaConfig?: Partial<import("@/lib/astrology/avastha/config").AvasthaConfig>;
  nameFirstLetter?: string;
  gender?: "male" | "female" | "not-applicable";
  houseSystem?: HouseSystem;
}

export interface PlanetPosition {
  id: string;
  name: string;
  symbol: string;
  longitude: number;
  sign: number;
  signName: string;
  degree: number;
  speed: number;
  motion: "D" | "R";
  declination: number;
  nakshatra: number;
  nakshatraName: string;
  pada: number;
  nakshatraLord: string;
  house: number;
  dignity: string;
  kp?: import("@/lib/astrology/kp-calculations").KpDetails;
  jaimini?: string;
}

export interface GrahaAvasthaReport {
  planet: string;
  sign: string;
  dignity: string;
  jagradadi: {
    state: string;
    signLord: string;
    naturalRelationship: string;
    compoundRelationship?: string;
    explanation: string;
  } | null;
  shayanadi: {
    state: string;
    remainder: number;
  } | null;
  calculationTrace: Record<string, unknown>;
}

export interface EphemerisResponse {
  input: EphemerisRequest;
  julianDay: number;
  ayanamsa: { name: string; degrees: number };
  ascendant: PlanetPosition;
  mc: PlanetPosition;
  planets: PlanetPosition[];
  bhavChalitPlanets: PlanetPosition[];
  points: PlanetPosition[];
  bhavChalitPoints: PlanetPosition[];
  houseCusps: Array<{ house: number; longitude: number; sign: number; signName: string; kp?: import("@/lib/astrology/kp-calculations").KpDetails }>;
  interceptedSigns: number[];
  houseCuspSystem: string;
  ashtakavarga?: Array<{ planet: string; bindus: number[]; total: number }>;
  sarvashtakavarga?: number[];
  grahaAvasthas: GrahaAvasthaReport[];
  avasthaReport?: import("@/lib/astrology/avastha/types").AvasthaReport;
  solarReturn?: {
    targetAge: number;
    ageMode: "completed" | "ongoing";
    utc: string;
    ascendant: PlanetPosition;
    planets: PlanetPosition[];
  };
  calculatedAt: string;
  engine: string;
}
