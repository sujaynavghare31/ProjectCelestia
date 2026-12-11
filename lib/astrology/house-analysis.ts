import { calculateArudhaPadas, getClassicalSignLord } from "@/lib/astrology/arudha-padas";
import { calculateAshtakavarga } from "@/lib/astrology/ashtakavarga";
import { DRISHTI_GRAHAS, grahaDrishtiDistances } from "@/lib/astrology/graha-drishti";
import { calculateKpDetails } from "@/lib/astrology/kp-calculations";
import { getWholeSignHouse } from "@/lib/astrology/planet-position-summary";
import type { EphemerisResponse, PlanetPosition } from "@/lib/kundali-types";

export const CLASSICAL_BHAVA_NAMES = [
  "Tanu", "Dhana", "Sahaja", "Sukha", "Putra", "Ripu",
  "Kalatra", "Randhra", "Dharma", "Karma", "Labha", "Vyaya",
] as const;

export const PLANET_SHORT_NAMES: Record<string, string> = {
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
};

const DRISHTI_GRAHA_SET = new Set<string>(DRISHTI_GRAHAS);

export type HouseAspect = { planet: PlanetPosition; distance: number };
export type HouseAnalysisRow = {
  house: number;
  sign: number;
  bhavaName: string;
  dagdha: boolean;
  intercepted: boolean;
  lord: string;
  lordPlacement: PlanetPosition | undefined;
  lordHouse: number | null;
  occupants: Array<{ planet: PlanetPosition; bhavaHouse: number | null }>;
  aspects: HouseAspect[];
  cusp: EphemerisResponse["houseCusps"][number] | undefined;
  kp: ReturnType<typeof calculateKpDetails> | null;
  pada: number | null;
  sav: number;
  arudhas: string[];
};

export function calculateHouseAspects(planets: readonly PlanetPosition[], targetSign: number): HouseAspect[] {
  return planets.flatMap((planet) => {
    if (!DRISHTI_GRAHA_SET.has(planet.name)) return [];
    return grahaDrishtiDistances(planet.name, true)
      .filter((distance) => (planet.sign + distance - 1) % 12 === targetSign)
      .map((distance) => ({ planet, distance }));
  });
}

export function buildHouseAnalysisRows({
  data,
  referenceSign,
  referenceHouse,
  dagdhaSigns,
  interceptedSigns,
}: {
  data: Pick<EphemerisResponse, "ascendant" | "planets" | "bhavChalitPlanets" | "houseCusps">;
  referenceSign: number;
  referenceHouse: number;
  dagdhaSigns: readonly number[];
  interceptedSigns: readonly number[];
}): { rows: HouseAnalysisRow[]; savTotal: number } {
  const positions = data.planets.map(({ name, sign }) => ({ name, sign }));
  const av = calculateAshtakavarga(positions, { name: "Ascendant", sign: data.ascendant.sign });
  const arudhas = calculateArudhaPadas({
    lagnaSign: data.ascendant.sign,
    planets: positions,
  });
  const houseByName = new Map(data.planets.map((planet) => [planet.name, planet]));
  const bhavaByName = new Map(data.bhavChalitPlanets.map((planet) => [planet.name, planet]));

  const rows = Array.from({ length: 12 }, (_, index): HouseAnalysisRow => {
    const house = index + 1;
    const sign = (referenceSign + index) % 12;
    const lord = getClassicalSignLord(sign);
    const lordPlacement = houseByName.get(lord);
    const lordHouse = lordPlacement ? getWholeSignHouse(lordPlacement.sign, referenceSign) : null;
    const cuspHouse = ((referenceHouse - 1 + index) % 12) + 1;
    const cusp = data.houseCusps.find((item) => item.house === cuspHouse);
    const kp = cusp ? calculateKpDetails(cusp.longitude) : null;
    const arudhaLabels = arudhas
      .filter((pada) => getWholeSignHouse(pada.signIndex, referenceSign) === house)
      .map(({ label }) => label);

    return {
      house,
      sign,
      bhavaName: CLASSICAL_BHAVA_NAMES[index],
      dagdha: dagdhaSigns.includes(sign),
      intercepted: interceptedSigns.includes(sign),
      lord,
      lordPlacement,
      lordHouse,
      occupants: data.planets
        .filter((planet) => planet.sign === sign)
        .map((planet) => {
          const bhavaPosition = bhavaByName.get(planet.name);
          const bhavaHouse = typeof bhavaPosition?.house === "number"
            ? ((bhavaPosition.house - referenceHouse + 12) % 12) + 1
            : null;
          return { planet, bhavaHouse };
        }),
      aspects: calculateHouseAspects(data.planets, sign),
      cusp,
      kp,
      pada: kp ? Math.floor(kp.nakshatraProgress * 4) + 1 : null,
      sav: av.sarvashtakavarga[sign],
      arudhas: arudhaLabels,
    };
  });

  return { rows, savTotal: av.sarvashtakavarga.reduce((sum, bindus) => sum + bindus, 0) };
}
