import { describe, expect, it } from "vitest";
import { charaKarakas, grahaArudhas } from "./jhoraExtras";

describe("JHora extras", () => {
  const planets = [
    { name: "Sun", sign: 4, degree: 19.7 }, { name: "Moon", sign: 1, degree: 3.9 }, { name: "Mars", sign: 4, degree: 3.8 },
    { name: "Mercury", sign: 4, degree: 5.0 }, { name: "Jupiter", sign: 9, degree: 14.7 }, { name: "Venus", sign: 3, degree: 17.0 },
    { name: "Saturn", sign: 6, degree: 29.2 }, { name: "Rahu", sign: 0, degree: 18.4 },
  ];
  it("8-karaka scheme counts Rahu backwards", () => {
    const rows = charaKarakas(planets, 8);
    expect(rows[0]).toMatchObject({ planet: "Saturn", karaka: "Atmakaraka" });
    expect(rows.find((row) => row.planet === "Rahu")?.effective).toBeCloseTo(11.6, 6);
    expect(rows).toHaveLength(8);
  });
  it("graha arudha of the Sun in Leo (own sign) goes to the 10th", () => {
    expect(grahaArudhas(planets).find((row) => row.planet === "Sun")).toEqual({ planet: "Sun", ownSign: 4, pada: 1 });
  });
});
