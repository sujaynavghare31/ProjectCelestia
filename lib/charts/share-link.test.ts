import { describe, expect, it } from "vitest";
import {
  buildShareUrl,
  buildTwitterShareUrl,
  buildWhatsAppShareText,
  decodeSharePayload,
  encodeSharePayload,
  type ShareChartInput,
} from "@/lib/charts/share-link";
import {
  decodeJamakkolShareSettings,
  encodeJamakkolShareSettings,
} from "@/lib/charts/jamakkol-share-link";

const input: ShareChartInput = {
  name: "Study Chart",
  sex: "female",
  date: "1992-03-14",
  time: "16:35:12",
  city: "Pune, India",
  lat: 18.5204,
  lng: 73.8567,
  timezone: "Asia/Kolkata",
  zodiacMode: "sidereal",
  ayanamsa: "lahiri",
  houseSystem: "placidus",
  chartStyle: "south",
  varga: 10,
  referenceLagna: "moon",
  lagnaSign: "Virgo",
  moonSign: "Taurus",
  nakshatra: "Rohini",
};

function encodeRawPayload(payload: Record<string, unknown>) {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

describe("share-link codec", () => {
  it("round-trips the public birth profile and chart settings", () => {
    const decoded = decodeSharePayload(encodeSharePayload(input));

    expect(decoded).toMatchObject({
      v: 1,
      n: "Study Chart",
      s: "F",
      d: input.date,
      t: input.time,
      c: input.city,
      la: input.lat,
      ln: input.lng,
      tz: input.timezone,
      z: input.zodiacMode,
      ay: input.ayanamsa,
      hs: input.houseSystem,
      st: input.chartStyle,
      vg: input.varga,
      rl: input.referenceLagna,
    });
  });

  it("omits a private name and ignores notes and internal identifiers", () => {
    const privateInput = {
      ...input,
      name: "Private Name",
      anonymous: true,
      id: "internal-user-id",
      notes: "Never put this in a link",
    };
    const token = encodeSharePayload(privateInput);
    const decoded = decodeSharePayload(token);

    expect(decoded).not.toHaveProperty("n");
    expect(decoded).not.toHaveProperty("id");
    expect(decoded).not.toHaveProperty("notes");
    expect(atob(token.replace(/-/g, "+").replace(/_/g, "/"))).not.toContain("Never put this in a link");
    expect(atob(token.replace(/-/g, "+").replace(/_/g, "/"))).not.toContain("internal-user-id");
  });

  it("returns null for malformed, truncated, out-of-range, or non-public payloads", () => {
    const valid = JSON.parse(atob(encodeSharePayload(input).replace(/-/g, "+").replace(/_/g, "/"))) as Record<string, unknown>;
    const outOfRange = { ...valid, la: 91 };
    const extraPrivateField = { ...valid, notes: "private" };

    expect(decodeSharePayload("%%%")).toBeNull();
    expect(decodeSharePayload(encodeSharePayload(input).slice(0, -4))).toBeNull();
    expect(decodeSharePayload(encodeRawPayload(outOfRange))).toBeNull();
    expect(decodeSharePayload(encodeRawPayload(extraPrivateField))).toBeNull();
    expect(() => encodeSharePayload({ ...input, date: "2024-02-30" })).toThrow();
  });

  it("encodes interactive, WhatsApp, and X links with the expected content", () => {
    const url = buildShareUrl("https://jyotishi.tech", input);
    const whatsapp = buildWhatsAppShareText(input, url);
    const twitter = new URL(buildTwitterShareUrl(input, url));

    expect(url).toMatch(/^https:\/\/jyotishi\.tech\/kundali\?s=/);
    expect(whatsapp).toContain(url);
    expect(twitter.origin + twitter.pathname).toBe("https://twitter.com/intent/tweet");
    expect(twitter.searchParams.get("url")).toBe(url);
    expect(twitter.searchParams.get("text")).toContain("#VedicAstrology #Jyotish");
  });

  it("uses a share-friendly title for current transit charts", () => {
    const url = buildShareUrl("https://jyotishi.tech", input);
    const whatsapp = buildWhatsAppShareText({ ...input, name: "Current transit" }, url);

    expect(whatsapp).toMatch(/^Shared Chart\n1992-03-14 · 16:35:12 · Pune, India/);
  });

  it("round-trips only public Jamakkol view settings", () => {
    const settings = {
      moment: "custom" as const,
      node: "mean" as const,
      degrees: "degmin" as const,
      showD9: true,
      d9Style: "both" as const,
      language: "ta" as const,
      upagrahas: ["yk", "gu"],
    };

    expect(decodeJamakkolShareSettings(encodeJamakkolShareSettings(settings))).toEqual({ v: 1, ...settings });
    expect(decodeJamakkolShareSettings("bad-token")).toBeNull();
  });
});
