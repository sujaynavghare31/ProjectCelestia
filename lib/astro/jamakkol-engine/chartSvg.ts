import { COLORS, colorForPoint, outerLabel as formatOuterLabel, OUTER_SLOTS, outerRingSignIndex, type JamakkolResult, type Point } from "./jamakkol";
import {
  JAMAKKOL_COPY,
  type JamakkolLanguage,
  translateExalted,
  translatePlanetShort,
  translatePointName,
  translateSign,
  translateWeekday,
  translateJamakkolHalf,
} from "../../../src/lib/jamakkol/jamakkol-locale";

const ABBR = ["Ari", "Tau", "Gem", "Can", "Leo", "Vir", "Lib", "Sco", "Sag", "Cap", "Aqu", "Pis"];
const GRID: (number | null)[][] = [[11, 0, 1, 2], [10, null, null, 3], [9, null, null, 4], [8, 7, 6, 5]];
const CHART_COLORS = {
  canvas: "#FFE8CC",
  surface: "#FFFCF5",
  house: "#955643",
  heading: "#3D6158",
};
const SIGN_ELEMENT_FILLS = ["#FFF4F3", "#F9FDEB", "#F5FAFC", "#F2FDFC"] as const;
const SHORT: Record<string, string> = {
  Udayam: "UD", Aarudam: "AR", Kavippu: "KV", Sun: "SU", Moon: "MO", Mars: "MA",
  Mercury: "ME", Jupiter: "JU", Venus: "VE", Saturn: "SA", Rahu: "RA", Ketu: "KE", Ascendant: "ASC", MC: "MC", Mandi: "Md",
};
const FULL_POINT_NAMES: Record<string, string> = {
  Udayam: "UD - Udayam",
  Aarudam: "AR - Aarudam",
  Kavippu: "KV - Kavippu",
};
const JAMA_BORDER_NAMES: Record<string, string> = {
  Sun: "J.SU", Mars: "J.MA", Jupiter: "J.JU", Mercury: "J.ME",
  Venus: "J.VE", Saturn: "J.SA", Moon: "J.MO", "Pambu (Rahu)": "J.SN",
};
const escapeXml = (value: string) => value.replace(/[&<>]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[character]!);
const degSec = (longitude: number) => {
  let totalSeconds = Math.round(longitude * 3600);
  const degrees = Math.floor((totalSeconds / 3600) % 30);
  totalSeconds %= 3600;
  if (totalSeconds < 0) totalSeconds += 3600;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${degrees}° ${String(minutes).padStart(2, "0")}′ ${String(seconds).padStart(2, "0")}″`;
};
const pointLabel = (point: Point, language: JamakkolLanguage) => {
  if (language === "en") return FULL_POINT_NAMES[point.name] ?? SHORT[point.name] ?? point.short;
  return translatePointName(point.name, language) || translatePlanetShort(point.short, language);
};

export type JamakkolDegreeFormat = "deg" | "degmin" | "none";
export interface JamakkolChartOptions {
  size?: number;
  title?: string;
  utcLabel?: string;
  language?: JamakkolLanguage;
  /** Degree shown after each label inside the sign boxes (default "degmin"). */
  degreeFormat?: JamakkolDegreeFormat;
  /** 1 = Jamakkol (D1) chart, 9 = Navamsa chart of the same points (no outer jama ring). */
  varga?: 1 | 9;
  /** Extra text for the subtitle, e.g. "Mean node". */
  subtitle?: string;
}

const mod360 = (value: number) => ((value % 360) + 360) % 360;
/** D9 longitude: sign = floor(L / 3°20′) mod 12, degree = (9 L) mod 30  →  (9 L) mod 360. */
export const navamsaLongitude = (longitude: number) => mod360(mod360(longitude) * 9);
export const navamsaSign = (longitude: number) => Math.floor(navamsaLongitude(longitude) / 30);

export function boxDegree(longitude: number, format: JamakkolDegreeFormat) {
  if (format === "none") return "";
  const inSign = mod360(longitude) % 30;
  let degrees = Math.floor(inSign);
  let minutes = Math.floor((inSign - degrees) * 60 + 1e-7);
  if (minutes === 60) { degrees += 1; minutes = 0; }
  return format === "deg" ? `${degrees}°` : `${degrees}°${String(minutes).padStart(2, "0")}′`;
}

/** The same Jamakkol result re-cast into the Navamsa (D9): every point moved to its D9 sign and degree. */
export function toNavamsaResult(result: JamakkolResult): JamakkolResult {
  const map = (point: Point): Point => {
    const longitude = navamsaLongitude(point.longitude);
    const signIndex = Math.floor(longitude / 30);
    return { ...point, longitude, signIndex, sign: result.boxes[signIndex].sign, displaySignIndex: undefined, vargottama: signIndex === point.signIndex };
  };
  const points = result.points.filter((point) => point.category !== "jama").map(map);
  const ascendant = result.ascendant ? map(result.ascendant) : null;
  const mc = result.mc ? map(result.mc) : null;
  const udSign = points.find((point) => point.name === "Udayam")?.signIndex ?? 0;
  const boxes = result.boxes.map((box, i) => ({ ...box, house: ((i - udSign + 12) % 12) + 1, asc: ascendant ? ascendant.signIndex === i : false, jama: [] }));
  return { ...result, points, ascendant, mc, boxes, gochara: points.filter((point) => point.category === "gochara"), jamaGrahas: [], udayam: points[0], aarudam: points[1], kavippu: points[2] };
}

export function renderJamakkolChart(result: JamakkolResult, options: JamakkolChartOptions = {}) {
  const language = options.language ?? "en";
  const degreeFormat = options.degreeFormat ?? "degmin";
  const isD9 = options.varga === 9;
  if (isD9) result = toNavamsaResult(result);
  const isTamil = language === "ta";
  const copy = JAMAKKOL_COPY[language];
  const size = options.size ?? 640;
  const band = 46;
  const chartSize = 640;
  const scale = size / (chartSize + band * 2);
  const cell = chartSize / 4;
  const x = (column: number) => band + column * cell;
  const y = (row: number) => band + row * cell;
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${chartSize + band * 2} ${chartSize + band * 2}" width="${size}" height="${size}" role="img" aria-label="${isTamil ? copy.legend : "Jamakkol South Indian chart"}">`,
    `<rect width="${chartSize + band * 2}" height="${chartSize + band * 2}" fill="${CHART_COLORS.canvas}" stroke="${COLORS.border}" stroke-width="2"/>`,
    `<rect x="${band}" y="${band}" width="${chartSize}" height="${chartSize}" fill="${CHART_COLORS.surface}" stroke="${COLORS.border}" stroke-width="2"/>`,
  ];

  GRID.forEach((row, rowIndex) => row.forEach((signIndex, columnIndex) => {
    if (signIndex === null) return;
    const boxX = x(columnIndex);
    const boxY = y(rowIndex);
    const box = result.boxes[signIndex];
    parts.push(`<rect x="${boxX}" y="${boxY}" width="${cell}" height="${cell}" fill="${SIGN_ELEMENT_FILLS[signIndex % SIGN_ELEMENT_FILLS.length]}" stroke="${COLORS.border}" stroke-width="1.2"/>`);
    const signLabel = isTamil ? translateSign(result.boxes[signIndex].sign, language) : ABBR[signIndex];
    parts.push(`<text x="${boxX + 6}" y="${boxY + 15}" fill="${COLORS.sign.text}" font-size="${isTamil ? 11 : 12}">${escapeXml(signLabel)}</text>`);
    parts.push(`<text x="${boxX + cell - 8}" y="${boxY + cell - 8}" fill="${CHART_COLORS.house}" font-size="12" text-anchor="end">${box.house}</text>`);
    if (box.asc) parts.push(`<text x="${boxX + cell - 6}" y="${boxY + 16}" fill="${COLORS.border}" font-size="12" font-weight="700" text-anchor="end">${isTamil ? "லக்னம்" : "ASC"}</text>`);
    const points = result.points.filter((point) => point.category === "points" && point.signIndex === signIndex);
    const angles = [result.ascendant, result.mc].filter((point): point is Point => !!point && point.signIndex === signIndex);
    const upagrahas = result.points.filter((point) => point.category === "upagraha" && point.signIndex === signIndex);
    const gochara = result.gochara.filter((point) => point.signIndex === signIndex);
    const showDegrees = degreeFormat !== "none";
    const lines = [...points, ...angles, ...gochara, ...upagrahas].map((point) => {
      const shortName = isTamil ? translatePlanetShort(SHORT[point.name] ?? point.short, language) : SHORT[point.name] ?? point.short;
      const base = point.retrograde && !FULL_POINT_NAMES[point.name]
        ? `(${shortName})`
        : showDegrees && FULL_POINT_NAMES[point.name] && !isTamil ? shortName : pointLabel(point, language);
      const degree = boxDegree(point.longitude, degreeFormat);
      return { text: `${base}${degree ? ` ${degree}` : ""}${point.vargottama ? " V" : ""}${point.exalted && showDegrees ? " ↑" : ""}`, color: colorForPoint(point) };
    });
    const lineHeight = lines.length ? Math.min(20, (cell - 24) / lines.length) : 0;
    const fontSize = lines.length > 6 ? Math.max(9, Math.min(13, lineHeight * 0.8)) : Math.min(showDegrees ? 14 : 15, Math.max(9, lineHeight * 0.74));
    const startY = boxY + cell / 2 - ((lines.length - 1) * lineHeight) / 2 + fontSize / 3;
    lines.forEach((line, index) => parts.push(`<text x="${boxX + cell / 2}" y="${startY + index * lineHeight}" fill="${line.color}" font-size="${fontSize}" font-weight="700" text-anchor="middle">${escapeXml(line.text)}</text>`));
  }));

  const centerX = band + chartSize / 2;
  const titleY = y(1) + 18;
  const title = options.title ?? (isD9 ? (isTamil ? "நவாம்சம் (D9)" : "D9 · NAVAMSA of the Jamakkol chart") : isTamil
    ? `${copy.chartTitle} · ${translateWeekday(result.jamam.weekday, language)} ${translateJamakkolHalf(result.jamam.half, language)} ஜாமம் #${result.jamam.number}`
    : `JAMAKKOL HORARY, ${result.jamam.weekday} ${result.jamam.half} Jamam # ${result.jamam.number}`);
  const utcLabel = options.utcLabel ?? `UTC${(result.input.tz ?? 5.5) >= 0 ? "+" : "-"}${String(Math.floor(Math.abs(result.input.tz ?? 5.5))).padStart(2, "0")}:${String(Math.round((Math.abs(result.input.tz ?? 5.5) % 1) * 60)).padStart(2, "0")}`;
  const [year, month, day] = result.input.date.split("-").map(Number);
  const englishMonthName = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][month - 1];
  const tamilMonthName = new Intl.DateTimeFormat("ta-IN", { month: "short", timeZone: "UTC" })
    .format(new Date(Date.UTC(year, month - 1, day)));
  const monthName = isTamil ? tamilMonthName : englishMonthName;
  const [hours, minutes, seconds = "0"] = result.input.time.split(":").map(String);
  const hour = Number(hours);
  const time = `${String(((hour + 11) % 12) + 1).padStart(2, "0")}:${minutes}:${seconds} ${isTamil ? (hour < 12 ? "காலை" : "மாலை") : hour < 12 ? "AM" : "PM"}`;
  const heading = [
    title,
    `${translateWeekday(result.jamam.weekday, language)}, ${String(day).padStart(2, "0")}-${monthName}-${year} ${time} (${utcLabel})`,
    [result.input.place ?? "", options.subtitle ?? ""].filter(Boolean).join(" · "),
    `${(result.input.lat ?? 0).toFixed(5)} / ${(result.input.lon ?? 0).toFixed(5)}`,
  ];
  heading.forEach((text, index) => text && parts.push(`<text x="${centerX}" y="${titleY + index * 15}" fill="${CHART_COLORS.heading}" font-size="12" font-weight="700" text-anchor="middle">${escapeXml(text)}</text>`));

  const tablePoints: Point[] = result.points.filter((point) => point.category !== "jama");
  if (result.ascendant) tablePoints.push(result.ascendant);
  if (result.mc) tablePoints.push(result.mc);
  tablePoints.sort((left, right) => left.longitude - right.longitude);
  const half = Math.ceil(tablePoints.length / 2);
  const tableY = titleY + 78;
  tablePoints.forEach((point, index) => {
    const columnX = index < half ? centerX - 160 + 8 : centerX + 8;
    const rowY = tableY + (index % half) * 18;
    const isFullPointName = !!FULL_POINT_NAMES[point.name];
    const labelWidth = point.name === "Mandi" || point.name === "MC"
      ? 44
      : isTamil ? (isFullPointName ? 68 : 54) : isFullPointName ? 76 : 36;
    const pointText = point.name === "Mandi"
      ? (isTamil ? "மாந்தி" : "Mandi")
      : pointLabel(point, language);
    parts.push(`<text x="${columnX}" y="${rowY}" fill="${colorForPoint(point)}" font-size="${isTamil ? 11 : isFullPointName ? 10.5 : 13}" font-weight="700">${escapeXml(pointText)}</text>`);
    parts.push(`<text x="${columnX + labelWidth}" y="${rowY}" fill="${colorForPoint(point)}" font-size="${isFullPointName ? 11.5 : 12.5}" font-weight="700" font-family="Consolas,Menlo,monospace">${degSec(point.longitude)}</text>`);
  });

  const signCells = new Map<number, { row: number; column: number }>();
  GRID.forEach((row, rowIndex) => row.forEach((signIndex, columnIndex) => {
    if (signIndex !== null) signCells.set(signIndex, { row: rowIndex, column: columnIndex });
  }));
  const bandTop = 22;
  const jamaBySign = new Map<number, Point[]>();
  result.jamaGrahas.forEach((point) => {
    const displaySignIndex = point.displaySignIndex ?? outerRingSignIndex(point.signIndex);
    const jamaPoints = jamaBySign.get(displaySignIndex) ?? [];
    jamaPoints.push(point);
    jamaBySign.set(displaySignIndex, jamaPoints);
  });
  jamaBySign.forEach((points, displaySignIndex) => {
    const cellPosition = signCells.get(displaySignIndex);
    const slot = OUTER_SLOTS[displaySignIndex];
    if (!cellPosition || !slot) return;
    const { row, column } = cellPosition;
    const centerX = x(column) + cell / 2;
    const centerY = y(row) + cell / 2;
    const edge = slot.side;
    points.forEach((point, index) => {
      const name = JAMA_BORDER_NAMES[point.name.replace("Jama ", "")] ?? point.short;
      const label = isTamil
        ? `${formatOuterLabel(translatePlanetShort(name.replace("J.", ""), language), point.longitude, displaySignIndex, false)}${point.exalted ? ` (${translateExalted(language)})` : ""}`
        : point.outerLabel?.replace(point.short, name) ??
          formatOuterLabel(name, point.longitude, displaySignIndex, point.exalted);
      const color = colorForPoint(point);
      if (edge === "top") parts.push(`<text x="${centerX}" y="${bandTop + index * 14}" fill="${color}" font-size="12" font-weight="700" text-anchor="middle">${escapeXml(label)}</text>`);
      if (edge === "bottom") parts.push(`<text x="${centerX}" y="${band + chartSize + 24 + index * 14}" fill="${color}" font-size="12" font-weight="700" text-anchor="middle">${escapeXml(label)}</text>`);
      if (edge === "right") parts.push(`<text transform="translate(${chartSize + band + 20 + index * 14},${centerY}) rotate(${slot.rotate})" fill="${color}" font-size="12" font-weight="700" text-anchor="middle">${escapeXml(label)}</text>`);
      if (edge === "left") parts.push(`<text transform="translate(${18 - index * 14},${centerY}) rotate(${slot.rotate})" fill="${color}" font-size="12" font-weight="700" text-anchor="middle">${escapeXml(label)}</text>`);
    });
  });

  parts.push("</svg>");
  return parts.join("");
}

// ---------------- North Indian (diamond) style, used for the D9 of the Jamakkol chart ----------------
// House 1 is the top-centre diamond; houses run anticlockwise. In Jamakkol the Udayam is the lagna, so
// house 1 holds the sign of the D9 Udayam (the ASC tag marks the D9 Ascendant, as in the South chart).
const NORTH_CENTRES: Array<[number, number]> = [
  [0.5, 0.27], [0.25, 0.11], [0.11, 0.25], [0.27, 0.5], [0.11, 0.75], [0.25, 0.89],
  [0.5, 0.73], [0.75, 0.89], [0.89, 0.75], [0.73, 0.5], [0.89, 0.25], [0.75, 0.11],
];
const NORTH_SIGN_NUMBER: Array<[number, number]> = [
  [0.5, 0.45], [0.25, 0.21], [0.21, 0.25], [0.45, 0.5], [0.21, 0.75], [0.25, 0.79],
  [0.5, 0.55], [0.75, 0.79], [0.79, 0.75], [0.55, 0.5], [0.79, 0.25], [0.75, 0.21],
];

export function renderJamakkolNorthChart(result: JamakkolResult, options: JamakkolChartOptions = {}) {
  const language = options.language ?? "en";
  const isTamil = language === "ta";
  const degreeFormat = options.degreeFormat ?? "degmin";
  const r = options.varga === 1 ? result : toNavamsaResult(result);
  const S = 640, pad = 20, size = options.size ?? 640;
  const X = (f: number) => pad + f * S, Y = (f: number) => pad + 40 + f * S;
  const udSign = r.points.find((p) => p.name === "Udayam")?.signIndex ?? 0;
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S + pad * 2} ${S + pad * 2 + 40}" width="${size}" height="${size}" role="img" aria-label="${options.varga === 1 ? "Jamakkol" : "D9 Navamsa"} North Indian chart">`,
    `<rect width="${S + pad * 2}" height="${S + pad * 2 + 40}" fill="${CHART_COLORS.canvas}"/>`,
    `<rect x="${X(0)}" y="${Y(0)}" width="${S}" height="${S}" fill="${CHART_COLORS.surface}" stroke="${COLORS.border}" stroke-width="2"/>`,
    `<path d="M${X(0)} ${Y(0)} L${X(1)} ${Y(1)} M${X(1)} ${Y(0)} L${X(0)} ${Y(1)} M${X(0.5)} ${Y(0)} L${X(1)} ${Y(0.5)} L${X(0.5)} ${Y(1)} L${X(0)} ${Y(0.5)} Z" fill="none" stroke="${COLORS.border}" stroke-width="1.4"/>`,
  ];
  const title = options.title ?? (options.varga === 1 ? "Jamakkol · North Indian" : "D9 · Navamsa · North Indian");
  parts.push(`<text x="${pad + S / 2}" y="${pad + 14}" fill="${CHART_COLORS.heading}" font-size="14" font-weight="700" text-anchor="middle">${escapeXml(title)}</text>`);
  if (options.subtitle) parts.push(`<text x="${pad + S / 2}" y="${pad + 31}" fill="${CHART_COLORS.heading}" font-size="11" text-anchor="middle">${escapeXml(options.subtitle)}</text>`);
  for (let house = 1; house <= 12; house += 1) {
    const sign = (udSign + house - 1) % 12;
    const [nx, ny] = NORTH_SIGN_NUMBER[house - 1];
    parts.push(`<text x="${X(nx)}" y="${Y(ny) + 4}" fill="${CHART_COLORS.house}" font-size="12" text-anchor="middle">${sign + 1}</text>`);
    const inSign = (p: Point) => p.signIndex === sign;
    const list = [
      ...r.points.filter((p) => p.category === "points" && inSign(p)),
      ...[r.ascendant, r.mc].filter((p): p is Point => !!p && inSign(p)),
      ...r.gochara.filter(inSign),
      ...r.points.filter((p) => p.category === "upagraha" && inSign(p)),
    ];
    const lines = list.map((point) => {
      const shortName = isTamil ? translatePlanetShort(SHORT[point.name] ?? point.short, language) : SHORT[point.name] ?? point.short;
      const base = point.retrograde ? `(${shortName})` : shortName;
      const degree = boxDegree(point.longitude, degreeFormat);
      return { text: `${base}${degree ? ` ${degree}` : ""}${point.vargottama ? " V" : ""}`, color: colorForPoint(point) };
    });
    const diamond = house === 1 || house === 4 || house === 7 || house === 10;
    const maxHeight = diamond ? 150 : 90;
    const lineHeight = lines.length ? Math.min(17, maxHeight / lines.length) : 0;
    const fontSize = Math.max(8, Math.min(diamond ? 13 : 11, lineHeight * 0.82));
    const [cx, cy] = NORTH_CENTRES[house - 1];
    const startY = Y(cy) - ((lines.length - 1) * lineHeight) / 2 + fontSize / 3;
    lines.forEach((line, index) => parts.push(`<text x="${X(cx)}" y="${startY + index * lineHeight}" fill="${line.color}" font-size="${fontSize}" font-weight="700" text-anchor="middle">${escapeXml(line.text)}</text>`));
  }
  parts.push("</svg>");
  return parts.join("");
}
