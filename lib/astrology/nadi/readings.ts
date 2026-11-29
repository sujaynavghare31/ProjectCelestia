// Chandra Kala Nadi prediction support.
//  • Portal interpretation: rule-based (Lagna sign + the nadiamsa's D150 sign and its lord) — NOT from the book.
//  • Your notes: from Chandra_Kala_Nadi_Readings_Modern.xlsx (columns O and P), keyed "Sign|nadiamsa no.".
import { SIGNS, SIGN_LORDS } from "@/src/lib/nadi/navamsa";

export type NadiNote = { note?: string; summary?: string };
export type NadiNotes = Record<string, NadiNote>;

const ELEMENTS = ["Fire", "Earth", "Air", "Water"] as const;
const PERSON: Record<string, string> = {
  Aries: "Energetic, direct and quick to start things; independent and competitive.",
  Taurus: "Steady, patient and practical; values comfort, security and loyalty.",
  Gemini: "Curious, talkative and adaptable; learns fast and likes variety.",
  Cancer: "Caring, protective and emotional; strongly attached to home and family.",
  Leo: "Confident, generous and proud; wants recognition and likes to lead.",
  Virgo: "Analytical, careful and helpful; detail-minded with high standards.",
  Libra: "Diplomatic, fair and sociable; seeks balance, beauty and partnership.",
  Scorpio: "Intense, private and determined; deep feelings and strong willpower.",
  Sagittarius: "Optimistic, principled and freedom-loving; drawn to learning and travel.",
  Capricorn: "Disciplined, ambitious and responsible; builds slowly but surely.",
  Aquarius: "Independent, idealistic and inventive; thinks in terms of groups and causes.",
  Pisces: "Sensitive, imaginative and compassionate; intuitive and spiritually inclined.",
};
const REFINE: Record<string, string> = { Fire: "adds drive and courage", Earth: "adds practicality and patience", Air: "adds intellect and social skill", Water: "adds sensitivity and intuition" };
export const NADI_CAREER: Record<string, string> = {
  Sun: "Government, administration, management or any role with authority and visibility.",
  Moon: "Public-facing work: hospitality, healthcare, food, retail, HR, counselling, travel.",
  Mars: "Engineering, technical or defence work, police, surgery, sports, real estate, start-ups.",
  Mercury: "Business and trade, IT/software, accounts, writing, media, teaching, sales.",
  Jupiter: "Teaching, law, finance and banking, advisory roles, religion, publishing.",
  Venus: "Arts, design, fashion, media, luxury goods, beauty, hospitality, finance.",
  Saturn: "Steady service roles, administration, industry, mining/oil, research, real estate; slow but lasting rise.",
};
const MARRIAGE: Record<string, string> = {
  Sun: "Wants a respected partner; ego clashes need care; marriage brings status.",
  Moon: "Emotional, family-centred marriage; partner is caring; moods need balance.",
  Mars: "Passionate but quick-tempered; delay or arguments possible — compatibility matching advised.",
  Mercury: "Friendly, communicative partner; marriage works as a partnership of minds.",
  Jupiter: "Supportive, ethical partner; good indication for a stable family and children.",
  Venus: "Romantic and harmonious; attractive partner; comforts through marriage.",
  Saturn: "Marriage may come later or with responsibility; durable once settled; older or serious partner.",
};
const HEALTH: Record<string, string> = {
  Sun: "Heart, eyes, bones and vitality; avoid overwork and heat.",
  Moon: "Digestion, fluids, chest and sleep; keep the mind calm.",
  Mars: "Blood pressure, injuries, inflammation and fevers; avoid haste.",
  Mercury: "Nerves, skin, breathing and stress; regular rest helps.",
  Jupiter: "Liver, weight and sugar balance; watch diet.",
  Venus: "Kidneys, throat, hormones and sugar; balance pleasures.",
  Saturn: "Joints, teeth, bones and chronic issues; keep active and warm.",
};

/** D150 sign of the physical 12′ part (own sign, forward — as in the Vargas tab). */
export const d150Sign = (sign: number, part: number) => (sign + part - 1) % 12;

export function portalNadiReading(sign: number, part: number) {
  const d150 = d150Sign(sign, part);
  const lord = SIGN_LORDS[d150];
  return {
    d150, d150Name: SIGNS[d150], lord,
    personality: `${PERSON[SIGNS[sign]]} The ${SIGNS[d150]} nadiamsa ${REFINE[ELEMENTS[d150 % 4]]}.`,
    career: NADI_CAREER[lord], marriage: MARRIAGE[lord], health: HEALTH[lord],
  };
}

export const noteKey = (sign: number, number: number) => `${SIGNS[sign]}|${number}`;

// ---------- minimal .xlsx reader (Readings sheet: A sign, C number, O note, P summary) ----------
async function inflateRaw(data: Uint8Array) {
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
async function unzip(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  let eocd = bytes.length - 22;
  while (eocd >= 0 && view.getUint32(eocd, true) !== 0x06054b50) eocd -= 1;
  if (eocd < 0) throw new Error("Not an .xlsx file.");
  const count = view.getUint16(eocd + 10, true);
  let p = view.getUint32(eocd + 16, true);
  const files = new Map<string, Uint8Array>();
  for (let i = 0; i < count; i += 1) {
    const method = view.getUint16(p + 10, true), size = view.getUint32(p + 20, true);
    const nameLen = view.getUint16(p + 28, true), extraLen = view.getUint16(p + 30, true), commentLen = view.getUint16(p + 32, true);
    const local = view.getUint32(p + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + nameLen));
    const dataStart = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const raw = bytes.subarray(dataStart, dataStart + size);
    if (/^xl\/(sharedStrings|workbook|worksheets\/sheet\d+)\.xml$|^xl\/_rels\/workbook\.xml\.rels$/.test(name)) files.set(name, method === 8 ? await inflateRaw(raw) : raw);
    p += 46 + nameLen + extraLen + commentLen;
  }
  return files;
}
const decodeXml = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&apos;/g, "'").replace(/&amp;/g, "&");

/** Reads your notes (columns O and P) from Chandra_Kala_Nadi_Readings_Modern.xlsx. */
export async function readNadiNotesFromXlsx(buffer: ArrayBuffer): Promise<NadiNotes> {
  const files = await unzip(buffer);
  const text = (name: string) => { const f = files.get(name); return f ? new TextDecoder().decode(f) : ""; };
  const shared = [...text("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => decodeXml([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join("")));
  const workbook = text("xl/workbook.xml");
  const rels = text("xl/_rels/workbook.xml.rels");
  const rid = workbook.match(/<sheet[^>]*name="Readings"[^>]*r:id="([^"]+)"/)?.[1];
  const target = rid ? rels.match(new RegExp(`Id="${rid}"[^>]*Target="([^"]+)"`))?.[1] ?? rels.match(new RegExp(`Target="([^"]+)"[^>]*Id="${rid}"`))?.[1] : undefined;
  const sheet = text(target ? `xl/${target.replace(/^\/?xl\//, "")}` : "xl/worksheets/sheet2.xml");
  if (!sheet) throw new Error("The 'Readings' sheet was not found.");
  const notes: NadiNotes = {};
  for (const row of sheet.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
    const cells: Record<string, string> = {};
    for (const c of row[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const [, col, attrs, inner = ""] = c;
      const v = inner.match(/<v>([\s\S]*?)<\/v>/)?.[1];
      const inline = inner.match(/<is>[\s\S]*?<t[^>]*>([\s\S]*?)<\/t>/)?.[1];
      cells[col] = /t="s"/.test(attrs) && v !== undefined ? shared[Number(v)] ?? "" : decodeXml(inline ?? v ?? "");
    }
    const sign = SIGNS.indexOf(cells.A as (typeof SIGNS)[number]);
    const number = Number(cells.C);
    if (sign < 0 || !(number >= 1 && number <= 150)) continue;
    const note = (cells.O ?? "").trim(), summary = (cells.P ?? "").trim();
    if (note || summary) notes[noteKey(sign, number)] = { note: note || undefined, summary: summary || undefined };
  }
  return notes;
}
