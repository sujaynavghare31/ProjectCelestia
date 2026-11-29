// Job (service) vs business (self-employment), traditional rules on the natal chart.
import { RULER, dignity, houseOf, signOf, type PBody } from "./engine";
import { vocationReport } from "./vocation";

export type JobBusiness = { job: number; business: number; leaning: "Job" | "Business" | "Both"; reasons: string[] };
const BENEFIC = new Set(["Jupiter", "Venus", "Mercury", "Moon"]);

export function jobVsBusiness(planets: PBody[], ascendant: number, mc: number, cusps: number[]): JobBusiness {
  const cuspsOk = cusps.length === 12 ? cusps : Array.from({ length: 12 }, (_, i) => (Math.floor(ascendant / 30) * 30 + i * 30) % 360);
  const lon = Object.fromEntries(planets.map((p) => [p.name, p.longitude])) as Record<string, number>;
  const ruler = (h: number) => RULER[signOf(cuspsOk[h - 1])];
  const houseOfPlanet = (name: string) => (lon[name] === undefined ? 0 : houseOf(lon[name], cuspsOk, ascendant));
  const inHouse = (h: number) => planets.filter((p) => houseOf(p.longitude, cuspsOk, ascendant) === h && !["Uranus", "Neptune", "Pluto", "Ketu"].includes(p.name)).map((p) => p.name);
  const v = vocationReport(Object.fromEntries(["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"].map((n) => [n, lon[n] ?? 0])), cuspsOk);
  const top = v.top.map((t) => t.planet);
  let job = 0, business = 0;
  const reasons: string[] = [];
  const r10 = ruler(10), r6 = ruler(6), r7 = ruler(7);
  if (houseOfPlanet(r10) === 6 || houseOfPlanet(r6) === 10) { job += 3; reasons.push("Your career planet is linked with the house of service and employment."); }
  if (inHouse(6).some((n) => BENEFIC.has(n)) || ["exalted", "own sign"].includes(dignity(r6, lon[r6] ?? 0))) { job += 2; reasons.push("A strong house of service favours steady employment."); }
  if (top.includes("Saturn") || top.includes("Moon")) { job += 2; reasons.push("Your strongest career planets (Saturn / Moon) suit organisations and public service."); }
  if (houseOfPlanet(r10) === 7 || houseOfPlanet(r7) === 10) { business += 3; reasons.push("Your career planet is linked with the house of partnership and trade."); }
  if ([1, 7, 11].includes(houseOfPlanet(r10))) { business += 2; reasons.push("Your career planet sits in a house of self-effort, trade or gains."); }
  if (top.some((n) => ["Mercury", "Mars", "Jupiter"].includes(n))) { business += 2; reasons.push("Enterprising planets (Mercury / Mars / Jupiter) are among your strongest career planets."); }
  const tradeHouses = [...inHouse(7), ...inHouse(11)].length;
  if (tradeHouses) { business += Math.min(2, tradeHouses); reasons.push("Planets in the houses of trade and gains support independent income."); }
  const sunHouse = houseOfPlanet("Sun");
  if ([1, 4, 7, 10].includes(sunHouse) || ["exalted", "own sign"].includes(dignity("Sun", lon.Sun ?? 0))) { job += 1; business += 1; reasons.push("A strong Sun gives authority — government service or leading your own venture."); }
  if ([7, 10].includes(houseOfPlanet("Rahu"))) { business += 1; reasons.push("Rahu here favours unconventional or foreign-linked business."); }
  if (v.modality === "Fixed") job += 1;
  if (v.modality === "Cardinal") business += 1;
  const total = job + business || 1;
  const jobPct = Math.round((job / total) * 100);
  const leaning = jobPct > 60 ? "Job" : jobPct < 40 ? "Business" : "Both";
  return { job: jobPct, business: 100 - jobPct, leaning, reasons: reasons.slice(0, 4) };
}
