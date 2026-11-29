// Extra Jaimini tables shown in Jagannatha Hora: 8 chara karakas (with Rahu) and graha arudhas.
const SIGN_LORDS = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"];
const KARAKA8 = ["Atmakaraka", "Amatyakaraka", "Bhratrikaraka", "Matrikaraka", "Pitrikaraka", "Putrakaraka", "Gnatikaraka", "Darakaraka"];
const KARAKA7 = ["Atmakaraka", "Amatyakaraka", "Bhratrikaraka", "Matrikaraka", "Putrakaraka", "Gnatikaraka", "Darakaraka"];

type Body = { name: string; sign: number; degree: number };

/** Chara karakas by degree in sign; in the 8-karaka scheme Rahu counts backwards (30° − degree). */
export function charaKarakas(planets: Body[], scheme: 7 | 8) {
  const names = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", ...(scheme === 8 ? ["Rahu"] : [])];
  const rows = names.flatMap((name) => {
    const planet = planets.find((item) => item.name === name);
    return planet ? [{ planet: name, sign: planet.sign, effective: name === "Rahu" ? 30 - planet.degree : planet.degree }] : [];
  }).sort((a, b) => b.effective - a.effective);
  const labels = scheme === 8 ? KARAKA8 : KARAKA7;
  return rows.map((row, index) => ({ ...row, karaka: labels[index] ?? "" }));
}

/** Graha arudha: count from the planet to its own sign, the same count again; 1st/7th from the own sign → 10th. */
export function grahaArudhas(planets: Body[]) {
  return ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"].flatMap((name) => {
    const planet = planets.find((item) => item.name === name);
    if (!planet) return [];
    return SIGN_LORDS.flatMap((lord, ownSign) => {
      if (lord !== name) return [];
      const distance = (ownSign - planet.sign + 12) % 12;
      let pada = (ownSign + distance) % 12;
      const fromOwn = (pada - ownSign + 12) % 12;
      if (fromOwn === 0 || fromOwn === 6) pada = (pada + 9) % 12;
      return [{ planet: name, ownSign, pada }];
    });
  });
}
