// The 28 Arabic lunar mansions (manazil), tropical, each 12°51′26″ (360/28) from 0° Aries —
// the Sayana counterpart of the nakshatras. Meanings: short traditional summaries.
export const LUNAR_MANSIONS: Array<{ name: string; meaning: string }> = [
  { name: "Al Sharatain", meaning: "beginnings, journeys, buying animals; quarrels" },
  { name: "Al Butain", meaning: "finding treasure, reconciliation, steady gains" },
  { name: "Al Thurayya", meaning: "good fortune, trade, travel by land and water" },
  { name: "Al Dabaran", meaning: "enmity and separation; building foundations" },
  { name: "Al Haq'ah", meaning: "learning, health, good will, travel" },
  { name: "Al Han'ah", meaning: "love and friendship, besieging, hunting" },
  { name: "Al Dhira", meaning: "gain and friendship, trade, harvest" },
  { name: "Al Nathrah", meaning: "love, friendship and travel; driving off trouble" },
  { name: "Al Tarf", meaning: "harvest, defence, illness to watch" },
  { name: "Al Jabhah", meaning: "love, strengthening buildings, help against enemies" },
  { name: "Al Zubrah", meaning: "fear and respect, voyages, profit through effort" },
  { name: "Al Sarfah", meaning: "prosperity for workers, crops and partnerships" },
  { name: "Al Awwa", meaning: "trade, harvest, liberating captives, marriage" },
  { name: "Al Simak", meaning: "favourable for marriage, healing and medicine" },
  { name: "Al Ghafr", meaning: "digging, finding treasure, friendship; quarrels between friends" },
  { name: "Al Zubana", meaning: "trade, release, buying and selling" },
  { name: "Al Iklil", meaning: "improving fortune, lasting love, building" },
  { name: "Al Qalb", meaning: "conflict and conspiracies; strong buildings" },
  { name: "Al Shaulah", meaning: "besieging, hunting, success over enemies" },
  { name: "Al Na'am", meaning: "taming animals, strengthening prisons, travel" },
  { name: "Al Baldah", meaning: "harvest, building, divorce or separation" },
  { name: "Sa'd al Dhabih", meaning: "escape, healing, release from bonds" },
  { name: "Sa'd Bula", meaning: "healing, marriage, friendship" },
  { name: "Sa'd al Su'ud", meaning: "good fortune, marriage, trade — luckiest of the 'Sa'd' mansions" },
  { name: "Sa'd al Akhbiyah", meaning: "revenge, besieging, protecting crops" },
  { name: "Al Fargh al Mukdim", meaning: "union and love, safety of travellers" },
  { name: "Al Fargh al Thani", meaning: "increase of trade, harvest, healing" },
  { name: "Batn al Hut", meaning: "trade, fishing, marriage, safe travel" },
];
export const MANSION_SPAN = 360 / 28;

/** Mansion number (1–28) and entry for a tropical longitude. */
export function lunarMansion(longitude: number) {
  const l = ((longitude % 360) + 360) % 360;
  const index = Math.min(27, Math.floor(l / MANSION_SPAN + 1e-9));
  return { number: index + 1, ...LUNAR_MANSIONS[index] };
}
