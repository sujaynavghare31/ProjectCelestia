export type JamakkolShareSettings = {
  v: 1;
  moment: "chart" | "now" | "custom";
  node: "true" | "mean";
  degrees: "deg" | "degmin" | "none";
  showD9: boolean;
  d9Style: "south" | "north" | "both";
  language: "en" | "ta";
  upagrahas: string[];
};

const VALID_UPAGRAHAS = new Set(["yk", "kl", "mr", "ap", "gu", "md"]);
const VALID_KEYS = new Set(["v", "moment", "node", "degrees", "showD9", "d9Style", "language", "upagrahas"]);

function encodeBase64Url(value: string) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function encodeJamakkolShareSettings(settings: Omit<JamakkolShareSettings, "v">): string {
  const upagrahas = [...new Set(settings.upagrahas)];
  if (
    !["chart", "now", "custom"].includes(settings.moment)
    || !["true", "mean"].includes(settings.node)
    || !["deg", "degmin", "none"].includes(settings.degrees)
    || !["south", "north", "both"].includes(settings.d9Style)
    || !["en", "ta"].includes(settings.language)
    || upagrahas.length > VALID_UPAGRAHAS.size
    || upagrahas.some((key) => !VALID_UPAGRAHAS.has(key))
  ) throw new TypeError("The Jamakkol view settings are not valid for sharing.");
  return encodeBase64Url(JSON.stringify({ v: 1, ...settings, upagrahas }));
}

export function decodeJamakkolShareSettings(token: string): JamakkolShareSettings | null {
  if (!token || token.length > 512 || !/^[A-Za-z0-9_-]+$/.test(token)) return null;
  try {
    const base64 = token.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const value: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const candidate = value as Record<string, unknown>;
    if (Object.keys(candidate).some((key) => !VALID_KEYS.has(key))) return null;
    if (
      candidate.v !== 1
      || !["chart", "now", "custom"].includes(String(candidate.moment))
      || !["true", "mean"].includes(String(candidate.node))
      || !["deg", "degmin", "none"].includes(String(candidate.degrees))
      || typeof candidate.showD9 !== "boolean"
      || !["south", "north", "both"].includes(String(candidate.d9Style))
      || !["en", "ta"].includes(String(candidate.language))
      || !Array.isArray(candidate.upagrahas)
      || candidate.upagrahas.length > VALID_UPAGRAHAS.size
      || candidate.upagrahas.some((key) => typeof key !== "string" || !VALID_UPAGRAHAS.has(key))
    ) return null;
    return {
      v: 1,
      moment: candidate.moment as JamakkolShareSettings["moment"],
      node: candidate.node as JamakkolShareSettings["node"],
      degrees: candidate.degrees as JamakkolShareSettings["degrees"],
      showD9: candidate.showD9,
      d9Style: candidate.d9Style as JamakkolShareSettings["d9Style"],
      language: candidate.language as JamakkolShareSettings["language"],
      upagrahas: [...new Set(candidate.upagrahas as string[])],
    };
  } catch {
    return null;
  }
}
