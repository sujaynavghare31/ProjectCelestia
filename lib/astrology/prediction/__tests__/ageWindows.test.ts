import { describe, expect, it } from "vitest";
import { TOPIC_AGE_WINDOW, topicNarrative } from "../narrative";
import { jobVsBusiness } from "../career";

const YEAR = 365.2422 * 86400000;
const planets = [
  { name: "Sun", longitude: 139.8, speed: 0.97 }, { name: "Moon", longitude: 33.9 }, { name: "Mars", longitude: 123.8 }, { name: "Mercury", longitude: 125.1 },
  { name: "Jupiter", longitude: 284.7 }, { name: "Venus", longitude: 107.0 }, { name: "Saturn", longitude: 199.2 }, { name: "Rahu", longitude: 17.2 },
  { name: "Ketu", longitude: 197.2 }, { name: "Uranus", longitude: 230.4 }, { name: "Neptune", longitude: 277.2 }, { name: "Pluto", longitude: 179.1 },
];
const birthMs = Date.UTC(1985, 8, 6, 1, 25);
const base = { planets, ascendant: 150.7, mc: 61.0, cusps: [] as number[], birthMs, female: false };

describe("prediction age windows", () => {
  it("uses the topic windows", () => {
    expect(TOPIC_AGE_WINDOW.marriage).toEqual([21, 60]);
    expect(new Date(birthMs + 21 * YEAR).getUTCFullYear()).toBe(2006);
    expect(new Date(birthMs + 60 * YEAR).getUTCFullYear()).toBe(2045);
    expect(new Date(birthMs + TOPIC_AGE_WINDOW.education[0] * YEAR).getUTCFullYear()).toBe(1990);
  });
  it("keeps every period inside its window", () => {
    for (const topic of ["marriage", "children", "education", "profession"] as const) {
      const n = topicNarrative({ ...base, topic, nowMs: Date.UTC(2026, 10, 29) });
      const [from, to] = TOPIC_AGE_WINDOW[topic];
      [...n.past, ...n.upcoming].forEach((p) => {
        expect(p.end).toBeGreaterThanOrEqual(birthMs + from * YEAR - 0.2 * YEAR);
        expect(p.start).toBeLessThanOrEqual(birthMs + to * YEAR + 0.2 * YEAR);
      });
      n.pastBlocks.concat(n.upcomingBlocks).forEach((b) => expect(b.periods.length).toBeLessThanOrEqual(2));
    }
  });
  it("a 10-year-old has no past marriage periods; upcoming starts at 21", () => {
    const n = topicNarrative({ ...base, topic: "marriage", nowMs: birthMs + 10 * YEAR });
    expect(n.past).toHaveLength(0);
    n.upcoming.forEach((p) => expect(p.end).toBeGreaterThan(birthMs + 20.8 * YEAR));
    expect(n.windowNote).toMatch(/start at age 21/);
  });
  it("labels career periods", () => {
    const n = topicNarrative({ ...base, topic: "profession", nowMs: Date.UTC(2026, 10, 29) });
    [...n.past, ...n.upcoming].forEach((p) => expect(p.title).toBeTruthy());
  });
});

describe("job vs business", () => {
  const cusps = Array.from({ length: 12 }, (_, i) => i * 30); // Aries rising, whole-sign-like cusps
  it("10th ruler in 6th with Saturn strong → job", () => {
    // 10th = Capricorn → Saturn; Saturn in Virgo (6th).
    const r = jobVsBusiness([{ name: "Sun", longitude: 15 }, { name: "Moon", longitude: 100 }, { name: "Mercury", longitude: 20 }, { name: "Venus", longitude: 40 }, { name: "Mars", longitude: 70 }, { name: "Jupiter", longitude: 160 }, { name: "Saturn", longitude: 165 }], 0, 270, cusps);
    expect(r.leaning).toBe("Job");
  });
  it("10th ruler in 7th with planets in 7th/11th → business", () => {
    // Saturn (10th lord) in Libra (7th); Mercury and Mars in Libra / Aquarius.
    const r = jobVsBusiness([{ name: "Sun", longitude: 95 }, { name: "Moon", longitude: 50 }, { name: "Mercury", longitude: 190 }, { name: "Venus", longitude: 130 }, { name: "Mars", longitude: 305 }, { name: "Jupiter", longitude: 310 }, { name: "Saturn", longitude: 195 }], 0, 270, cusps);
    expect(r.leaning).toBe("Business");
    expect(r.job + r.business).toBe(100);
  });
});
