// Mrityu Bhaga table from Mrityu_Bhaga_Checker.xlsx (Phaladeepika / Jataka Parijata tradition), sidereal degrees per sign.
export const MRITYU_BHAGA: Record<string, number[]> = {
  Lagna: [1, 9, 22, 22, 25, 2, 4, 23, 18, 20, 24, 10],
  Sun: [20, 9, 12, 6, 8, 24, 16, 17, 22, 2, 3, 23],
  Moon: [26, 12, 13, 25, 24, 11, 26, 14, 13, 25, 5, 12],
  Mars: [19, 28, 25, 23, 29, 28, 14, 21, 2, 15, 11, 6],
  Mercury: [15, 14, 13, 12, 8, 18, 20, 10, 21, 22, 7, 5],
  Jupiter: [19, 29, 12, 27, 6, 4, 13, 10, 17, 11, 15, 28],
  Venus: [28, 15, 11, 17, 10, 13, 4, 6, 27, 12, 29, 19],
  Saturn: [10, 4, 7, 9, 12, 16, 3, 18, 28, 14, 13, 15],
  Rahu: [14, 13, 12, 11, 24, 23, 22, 21, 10, 20, 18, 8],
  Ketu: [8, 18, 20, 10, 21, 22, 23, 24, 11, 12, 13, 14],
  Gulika: [23, 24, 11, 12, 13, 14, 8, 18, 20, 10, 21, 22],
};
export const MRITYU_EFFECT: Record<string, string> = {
  Lagna: "constitution and general vitality need care; obstacles in life",
  Sun: "father, heart, eyes, vitality and favour from authority need care",
  Moon: "mind, mother, body fluids and early-childhood health need care",
  Mars: "blood, injuries, surgery, siblings — take care against accidents",
  Mercury: "nerves, skin, speech, education and business need care",
  Jupiter: "liver, fat / sugar balance, children, wisdom and wealth need care",
  Venus: "reproductive and urinary system, marriage and comforts need care",
  Saturn: "chronic conditions, bones and joints; delays",
  Rahu: "hidden or hard-to-diagnose complaints, fears; avoid toxins",
  Ketu: "sudden events, obscure or viral complaints",
  Gulika: "general weakness of the house it occupies",
};
/** Bodies within `orb` of their Mrityu Bhaga degree (degree within sign vs table value), and "near" within 2 × orb. */
export function mrityuBhaga(positions: Record<string, number>, orb = 1) {
  return Object.entries(positions).filter(([n]) => MRITYU_BHAGA[n]).map(([name, lon]) => {
    const l = ((lon % 360) + 360) % 360;
    const sign = Math.floor(l / 30);
    const deg = l - sign * 30;
    const mb = MRITYU_BHAGA[name][sign];
    const distance = Math.abs(deg - mb);
    return { name, sign, degree: deg, mb, distance, status: distance <= orb ? "in" as const : distance <= 2 * orb ? "near" as const : "clear" as const, effect: MRITYU_EFFECT[name] };
  });
}
