import type { EphemerisResponse, PlanetPosition } from "@/lib/kundali-types";
import type { BirthProfile } from "@/lib/kundali-store";
import { getLagnaLordFromLongitude } from "@/lib/astrology/lagna-lord";
import { getPanchang } from "@/lib/astrology/panchang";
import { localDateTimeToUtc } from "@/lib/astrology/timezone";
import { degreeToDms, SIGNS } from "@/components/charts/chart-display-helpers";
import { nakshatraName, planetName, signName } from "@/lib/astrology/localization";
import { dashaPath, subPeriods, vimshottari, type DashaPeriod } from "@/src/lib/kp/dasha";

type JsPdfConstructor = typeof import("jspdf").jsPDF;
type ExportProfile = Pick<BirthProfile, "name" | "sex" | "date" | "time" | "lat" | "lng" | "timezone" | "city" | "notes">;
type ChartImageSource = SVGSVGElement | HTMLElement;

export type KundaliExportInput = {
  primarySvg: ChartImageSource;
  companionSvg: ChartImageSource;
  chartName: string;
  chartMode: "birth" | "transit";
  profile: ExportProfile;
  activeData: EphemerisResponse;
  birthData: EphemerisResponse | null;
  primaryChartTitle: string;
  companionChartTitle: string;
  primaryReference: string;
  companionReference: string;
  houseCusps: string;
  overlayTransits: boolean;
  transitTimestamp: string;
  kharaPoints: Array<{
    name: string;
    sixtyFourthNavamsaSign: number;
    twentySecondDrekkanaSign: number;
  }>;
};

type RasterizedSvg = { dataUrl: string; width: number; height: number };

function safeFilename(name: string, suffix: string) {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "kundali";
  return `${slug}-${suffix}`;
}

function inlineComputedStyles(source: Element, clone: Element) {
  const sourceNodes = [source, ...source.querySelectorAll("*")];
  const cloneNodes = [clone, ...clone.querySelectorAll("*")];
  sourceNodes.forEach((sourceNode, index) => {
    const cloneNode = cloneNodes[index];
    if (!cloneNode || !("style" in cloneNode)) return;
    const computed = window.getComputedStyle(sourceNode);
    for (let propertyIndex = 0; propertyIndex < computed.length; propertyIndex += 1) {
      const property = computed.item(propertyIndex);
      (cloneNode as HTMLElement | SVGElement).style.setProperty(property, computed.getPropertyValue(property));
    }
  });
}

function loadSvgImage(svgUrl: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("An active chart could not be rasterized for export."));
    image.src = svgUrl;
  });
}

async function rasterizeSvg(source: ChartImageSource): Promise<RasterizedSvg> {
  const isSvg = source instanceof SVGSVGElement;
  const bounds = source.getBoundingClientRect();
  const viewBox = isSvg ? source.viewBox.baseVal : null;
  const width = bounds.width || (isSvg ? source.width.baseVal.value || viewBox?.width : 0) || 0;
  const height = bounds.height || (isSvg ? source.height.baseVal.value || viewBox?.height : 0) || 0;
  if (!width || !height || (isSvg && (!viewBox?.width || !viewBox.height))) {
    throw new Error("An active chart has no measurable dimensions to export.");
  }

  await document.fonts.ready;
  const clone = source.cloneNode(true) as ChartImageSource;
  inlineComputedStyles(source, clone);

  let exportSvg: SVGSVGElement;
  if (isSvg) {
    const svgClone = clone as SVGSVGElement;
    svgClone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    svgClone.setAttribute("width", String(width));
    svgClone.setAttribute("height", String(height));
    svgClone.setAttribute("preserveAspectRatio", "xMidYMid meet");
    svgClone.style.width = `${width}px`;
    svgClone.style.height = `${height}px`;
    exportSvg = svgClone;
  } else {
    const htmlClone = clone as HTMLElement;
    htmlClone.setAttribute("xmlns", "http://www.w3.org/1999/xhtml");
    htmlClone.style.width = `${width}px`;
    htmlClone.style.height = `${height}px`;
    const svgWrapper = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svgWrapper.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    svgWrapper.setAttribute("width", String(width));
    svgWrapper.setAttribute("height", String(height));
    svgWrapper.setAttribute("viewBox", `0 0 ${width} ${height}`);
    const foreignObject = document.createElementNS("http://www.w3.org/2000/svg", "foreignObject");
    foreignObject.setAttribute("width", String(width));
    foreignObject.setAttribute("height", String(height));
    foreignObject.appendChild(htmlClone);
    svgWrapper.appendChild(foreignObject);
    exportSvg = svgWrapper;
  }

  const svgBlob = new Blob([new XMLSerializer().serializeToString(exportSvg)], {
    type: "image/svg+xml;charset=utf-8",
  });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const image = await loadSvgImage(svgUrl);
    const scale = 2;
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("The browser could not create an offscreen chart canvas.");
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.scale(scale, scale);
    context.drawImage(image, 0, 0, width, height);
    return { dataUrl: canvas.toDataURL("image/png"), width, height };
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

function fitCanvasText(context: CanvasRenderingContext2D, text: string, width: number) {
  if (context.measureText(text).width <= width) return text;
  let shortened = text;
  while (shortened.length > 1 && context.measureText(`${shortened}…`).width > width) {
    shortened = shortened.slice(0, -1);
  }
  return `${shortened}…`;
}

function drawCanvasCard(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number) {
  context.fillStyle = "#ffffff";
  context.fillRect(x, y, width, height);
  context.strokeStyle = "#e7e5e4";
  context.lineWidth = 1;
  context.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
}

function drawContainedCanvasImage(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  maxWidth: number,
  maxHeight: number,
) {
  const scale = Math.min(maxWidth / image.naturalWidth, maxHeight / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  context.drawImage(image, x + (maxWidth - width) / 2, y + (maxHeight - height) / 2, width, height);
}

function formatCoordinates(profile: ExportProfile) {
  return `${profile.lat.toFixed(4)}, ${profile.lng.toFixed(4)}`;
}

function formatGender(sex: ExportProfile["sex"]) {
  return sex === "male" ? "Male" : sex === "female" ? "Female" : "Not specified";
}

function profileBirthDetails(profile: ExportProfile) {
  return `${profile.name || "Unnamed chart"} · ${formatGender(profile.sex)} · ${profile.date || "Date unavailable"} · ${profile.time || "Time unavailable"}`;
}

function resolveDashaTimezoneDate(date: Date, timezone: string) {
  const offset = timezone.match(/^([+-])(\d{2}):(\d{2})$/);
  const dateToFormat = offset
    ? new Date(date.getTime() + (offset[1] === "+" ? 1 : -1) * (Number(offset[2]) * 60 + Number(offset[3])) * 60_000)
    : date;
  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: offset ? "UTC" : timezone,
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(dateToFormat);
  } catch {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: "UTC",
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(date);
  }
}

function formatPeriodRange(period: DashaPeriod, timezone: string) {
  return `${resolveDashaTimezoneDate(period.start, timezone)} - ${resolveDashaTimezoneDate(period.end, timezone)}`;
}

function getDashaDetails(input: KundaliExportInput) {
  const birthData = input.birthData;
  const moon = birthData?.planets.find((planet) => planet.name === "Moon");
  if (!birthData || !moon) return null;

  const birthTime = birthData.input.time.length === 5 ? `${birthData.input.time}:00` : birthData.input.time;
  const birthUtc = localDateTimeToUtc(birthData.input.date, birthTime, birthData.input.timezone);
  const now = new Date();
  const path = dashaPath(moon.longitude, birthUtc.getTime(), now, 3);
  const timeline = vimshottari(moon.longitude, birthUtc.getTime(), 1).periods;
  const activeMahadasha = path[0] ?? null;
  const antardashas = activeMahadasha ? subPeriods(activeMahadasha) : [];
  return {
    path,
    timeline,
    activeMahadasha,
    activeAntardasha: path[1] ?? null,
    activePratyantardasha: path[2] ?? null,
    antardashas,
  };
}

function getBirthAnchors(birthData: EphemerisResponse | null) {
  const moon = birthData?.planets.find((planet) => planet.name === "Moon");
  if (!birthData || !moon) return null;
  const lord = getLagnaLordFromLongitude(birthData.ascendant.longitude);
  return {
    lagnaLord: lord ? planetName(lord, "initials") : "—",
    moonRashi: signName(moon.signName, "en"),
    janmaNakshatra: `${nakshatraName(moon.nakshatraName, "en")} · Pada ${moon.pada}`,
  };
}

function canvasDashaLine(dasha: ReturnType<typeof getDashaDetails>) {
  if (!dasha?.path.length) return "Dasha unavailable";
  return dasha.path.slice(0, 3).map((period, index) => {
    const lord = period.lords[period.lords.length - 1];
    return `${["MD", "AD", "PD"][index]} ${planetName(lord, "en")}`;
  }).join(" · ");
}

function createReportSummary(input: KundaliExportInput) {
  const panchang = getPanchang(input.activeData.input.date, input.activeData.planets, "en");
  const anchors = getBirthAnchors(input.birthData);
  const dasha = getDashaDetails(input);
  return { panchang, anchors, dasha };
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function canvasBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("The report image could not be encoded as PNG."));
    }, "image/png");
  });
}

export async function renderKundaliPngBlob(input: KundaliExportInput): Promise<Blob> {
  const [primary, companion] = await Promise.all([
    rasterizeSvg(input.primarySvg),
    rasterizeSvg(input.companionSvg),
  ]);
  const primaryImage = await loadSvgImageFromDataUrl(primary.dataUrl);
  const companionImage = await loadSvgImageFromDataUrl(companion.dataUrl);
  const summary = createReportSummary(input);

  const scale = 2;
  const width = 800;
  const height = 806;
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("The browser could not create the report image canvas.");
  context.scale(scale, scale);
  context.fillStyle = "#f7f5f2";
  context.fillRect(0, 0, width, height);
  drawCanvasCard(context, 14, 14, width - 28, height - 28);

  const left = 30;
  const contentWidth = width - left * 2;
  const profile = input.profile;
  context.textAlign = "left";
  context.fillStyle = "#9f452c";
  context.font = "700 11px Inter, system-ui, sans-serif";
  context.fillText("PROJECT CELESTIA · JYOTISHI.TECH", left, 37);
  context.fillStyle = "#1c1917";
  context.font = "700 19px Inter, system-ui, sans-serif";
  context.fillText(fitCanvasText(context, input.chartName, contentWidth * 0.68), left, 64);
  context.textAlign = "right";
  context.fillStyle = "#57534e";
  context.font = "600 12px Inter, system-ui, sans-serif";
  context.fillText(formatGender(profile.sex), width - left, 63);
  context.textAlign = "left";
  context.fillStyle = "#57534e";
  context.font = "11px Inter, system-ui, sans-serif";
  context.fillText(fitCanvasText(context, profileBirthDetails(profile), contentWidth), left, 86);
  const place = `${profile.city || "Coordinates"} · ${formatCoordinates(profile)}`;
  context.fillText(fitCanvasText(context, place, contentWidth), left, 105);
  const config = [
    `${input.activeData.input.zodiacMode === "tropical" ? "Western · Sayana" : "Vedic · Nirayana"}`,
    `Ayanamsa ${input.activeData.ayanamsa.name}`,
    `Bhava cusps ${input.houseCusps}`,
    `Reference Lagna ${input.primaryReference} / ${input.companionReference}`,
    input.overlayTransits ? `Transit ${input.transitTimestamp}` : null,
  ].filter(Boolean).join(" · ");
  context.fillStyle = "#78716c";
  context.font = "10px Inter, system-ui, sans-serif";
  context.fillText(fitCanvasText(context, config, contentWidth), left, 124);

  const panchangY = 143;
  const panchangHeight = 58;
  drawCanvasCard(context, left, panchangY, contentWidth, panchangHeight);
  context.fillStyle = "#1c1917";
  context.font = "700 11px Inter, system-ui, sans-serif";
  context.fillText("Panchang", left + 14, panchangY + 19);
  const panchangItems = [
    ["Vara", summary.panchang?.weekday ?? "—"],
    ["Tithi", summary.panchang?.tithi ?? "—"],
    ["Nakshatra", summary.panchang?.nakshatra ?? "—"],
    ["Yoga", summary.panchang?.yoga ?? "—"],
    ["Karana", summary.panchang?.karana ?? "—"],
  ];
  const panchangCellWidth = (contentWidth - 28) / panchangItems.length;
  panchangItems.forEach(([label, value], index) => {
    const x = left + 14 + index * panchangCellWidth;
    context.fillStyle = "#78716c";
    context.font = "9px Inter, system-ui, sans-serif";
    context.fillText(label, x, panchangY + 36);
    context.fillStyle = "#292524";
    context.font = "600 10px Inter, system-ui, sans-serif";
    context.fillText(fitCanvasText(context, value, panchangCellWidth - 8), x, panchangY + 50);
  });

  const chartY = 218;
  const chartWidth = (contentWidth - 18) / 2;
  const chartHeight = 376;
  const chartCards = [
    { title: input.primaryChartTitle, image: primaryImage, x: left },
    { title: input.companionChartTitle, image: companionImage, x: left + chartWidth + 18 },
  ];
  chartCards.forEach(({ title, image, x }) => {
    drawCanvasCard(context, x, chartY, chartWidth, chartHeight);
    context.fillStyle = "#292524";
    context.font = "700 12px Inter, system-ui, sans-serif";
    context.fillText(fitCanvasText(context, title, chartWidth - 24), x + 12, chartY + 21);
    drawContainedCanvasImage(context, image, x + 12, chartY + 30, chartWidth - 24, chartHeight - 42);
  });

  const summaryY = 610;
  const summaryHeight = 152;
  drawCanvasCard(context, left, summaryY, contentWidth, summaryHeight);
  const summaryColumnWidth = contentWidth / 2;
  const summaryColumns = [
    {
      title: "Vimshottari Dasha",
      lines: [
        canvasDashaLine(summary.dasha),
        summary.dasha?.activeAntardasha
          ? `AD ends ${resolveDashaTimezoneDate(summary.dasha.activeAntardasha.end, profile.timezone)}`
          : "Antardasha end unavailable",
      ],
    },
    {
      title: "Khara Positions",
      lines: input.kharaPoints.length
        ? input.kharaPoints.map((point) => `${point.name} · 64th ${signNameFromIndex(point.sixtyFourthNavamsaSign)} · 22nd ${signNameFromIndex(point.twentySecondDrekkanaSign)}`)
        : ["Khara positions unavailable"],
    },
  ];
  summaryColumns.forEach(({ title, lines }, index) => {
    const x = left + 14 + index * summaryColumnWidth;
    context.fillStyle = "#9f452c";
    context.font = "700 10px Inter, system-ui, sans-serif";
    context.fillText(fitCanvasText(context, title, summaryColumnWidth - 24), x, summaryY + 22);
    lines.forEach((line, lineIndex) => {
      context.fillStyle = lineIndex === 0 ? "#292524" : "#57534e";
      context.font = `${lineIndex === 0 ? "600" : "400"} 10px Inter, system-ui, sans-serif`;
      context.fillText(fitCanvasText(context, line, summaryColumnWidth - 24), x, summaryY + 45 + lineIndex * 20);
    });
  });
  context.textAlign = "center";
  context.fillStyle = "#78716c";
  context.font = "10px Inter, system-ui, sans-serif";
  context.fillText("Project Celestia · jyotishi.tech", width / 2, 787);

  return canvasBlob(canvas);
}

export async function exportKundaliPng(input: KundaliExportInput) {
  downloadBlob(await renderKundaliPngBlob(input), safeFilename(input.chartName, "kundali.png"));
}

async function loadSvgImageFromDataUrl(dataUrl: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("An active chart image could not be composed into the report."));
    image.src = dataUrl;
  });
}

function signNameFromIndex(sign: number) {
  return SIGNS[((sign % 12) + 12) % 12] ?? "—";
}

function pdfText(pdf: InstanceType<JsPdfConstructor>, text: string | string[], x: number, y: number, options?: Record<string, unknown>) {
  pdf.text(text, x, y, options);
}

function pdfWrappedLines(pdf: InstanceType<JsPdfConstructor>, text: string, width: number) {
  return pdf.splitTextToSize(text, width) as string[];
}

function pdfSectionTitle(pdf: InstanceType<JsPdfConstructor>, title: string, x: number, y: number) {
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8);
  pdf.setTextColor(41, 37, 36);
  pdfText(pdf, title, x, y);
}

function drawPdfFooter(pdf: InstanceType<JsPdfConstructor>, page: number) {
  pdf.setDrawColor(231, 229, 228);
  pdf.setLineWidth(0.25);
  pdf.line(12, 284, 198, 284);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(7);
  pdf.setTextColor(120, 113, 108);
  pdfText(pdf, `Page ${page} of 2 · jyotishi.tech`, 105, 290, { align: "center" });
}

function drawPdfPanchang(pdf: InstanceType<JsPdfConstructor>, input: KundaliExportInput, y: number) {
  const panchang = getPanchang(input.activeData.input.date, input.activeData.planets, "en");
  const values = [
    ["Vara", panchang?.weekday ?? "—"],
    ["Tithi", panchang?.tithi ?? "—"],
    ["Nakshatra", panchang?.nakshatra ?? "—"],
    ["Yoga", panchang?.yoga ?? "—"],
    ["Karana", panchang?.karana ?? "—"],
  ];
  const x = 12;
  const width = 186;
  const height = 15;
  const cellWidth = width / values.length;
  pdf.setFillColor(250, 248, 245);
  pdf.setDrawColor(231, 229, 228);
  pdf.roundedRect(x, y, width, height, 1.5, 1.5, "FD");
  values.forEach(([label, value], index) => {
    const cellX = x + index * cellWidth + 3;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(6);
    pdf.setTextColor(120, 113, 108);
    pdfText(pdf, label, cellX, y + 5);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(6.4);
    pdf.setTextColor(41, 37, 36);
    pdfText(pdf, pdfWrappedLines(pdf, value, cellWidth - 5).slice(0, 1), cellX, y + 10);
  });
  return y + height;
}

function drawPdfSummary(pdf: InstanceType<JsPdfConstructor>, input: KundaliExportInput, y: number) {
  const summary = createReportSummary(input);
  const anchors = summary.anchors;
  const details = [
    {
      title: "Lagna Snapshot",
      value: anchors ? `${anchors.lagnaLord} · ${anchors.moonRashi} · ${anchors.janmaNakshatra}` : "Birth anchors unavailable",
    },
    {
      title: "Khara Positions",
      value: input.kharaPoints.length
        ? input.kharaPoints.map((point) => `${point.name}: ${signNameFromIndex(point.sixtyFourthNavamsaSign)} / ${signNameFromIndex(point.twentySecondDrekkanaSign)}`).join(" · ")
        : "Unavailable",
    },
  ];
  const boxX = 12;
  const boxWidth = 186;
  const boxHeight = 18;
  pdf.setFillColor(250, 248, 245);
  pdf.setDrawColor(231, 229, 228);
  pdf.roundedRect(boxX, y, boxWidth, boxHeight, 1.5, 1.5, "FD");
  details.forEach(({ title, value }, index) => {
    const x = boxX + 4 + index * (boxWidth / 2);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(6);
    pdf.setTextColor(159, 69, 44);
    pdfText(pdf, title, x, y + 6);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(5.8);
    pdf.setTextColor(41, 37, 36);
    pdfText(pdf, pdfWrappedLines(pdf, value, boxWidth / 2 - 9).slice(0, 2), x, y + 11);
  });
  return y + boxHeight;
}

function karakaName(karaka: string | undefined) {
  const names: Record<string, string> = {
    AK: "Atmakaraka",
    AmK: "Amatyakaraka",
    BK: "Bhratrikaraka",
    MK: "Matrikaraka",
    PK: "Putrakaraka",
    GK: "Gnatikaraka",
    DK: "Darakaraka",
  };
  return karaka ? names[karaka] ?? karaka : "—";
}

function drawPlanetTable(pdf: InstanceType<JsPdfConstructor>, data: EphemerisResponse, y: number) {
  const x = 12;
  const widths = [19, 28, 21, 43, 26, 19, 30];
  const headers = ["Graha", "Karaka", "Sign", "Nakshatra (Pada)", "Longitude", "Motion", "Dignity"];
  const headerHeight = 8;
  const rowHeight = 6.5;
  const rows = [data.ascendant, ...data.planets];
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(5.8);
  pdf.setTextColor(255, 255, 255);
  pdf.setFillColor(78, 70, 65);
  pdf.rect(x, y, widths.reduce((sum, width) => sum + width, 0), headerHeight, "F");
  let columnX = x;
  headers.forEach((header, index) => {
    pdfText(pdf, header, columnX + 2, y + 5.2);
    columnX += widths[index];
  });

  rows.forEach((position, rowIndex) => {
    const rowY = y + headerHeight + rowIndex * rowHeight;
    const rowColor: [number, number, number] = rowIndex % 2 === 0 ? [255, 255, 255] : [250, 248, 245];
    pdf.setFillColor(...rowColor);
    pdf.setDrawColor(231, 229, 228);
    pdf.rect(x, rowY, widths.reduce((sum, width) => sum + width, 0), rowHeight, "FD");
    const values = [
      position.name,
      karakaName(position.jaimini),
      signName(position.signName, "en"),
      `${nakshatraName(position.nakshatraName, "en")} · ${position.pada}`,
      degreeToDms(position.degree),
      position.motion === "R" ? "Retrograde" : "Direct",
      position.dignity || "—",
    ];
    columnX = x;
    values.forEach((value, index) => {
      const cellWidth = widths[index];
      pdf.setFont("helvetica", index === 0 ? "bold" : "normal");
      pdf.setFontSize(index === 3 ? 5.2 : 5.7);
      if (index === 5 && position.motion === "R") pdf.setTextColor(159, 69, 44);
      else if (index === 6 && ["Own", "Friend", "Friendly", "Exalted", "Moolatrikona"].includes(position.dignity)) pdf.setTextColor(22, 101, 52);
      else if (index === 6 && ["Enemy", "Debilitated"].includes(position.dignity)) pdf.setTextColor(159, 69, 44);
      else pdf.setTextColor(41, 37, 36);
      pdfText(pdf, pdfWrappedLines(pdf, value, cellWidth - 4).slice(0, 1), columnX + 2, rowY + 4.4);
      columnX += cellWidth;
    });
  });
  return y + headerHeight + rows.length * rowHeight;
}

function dashaLord(period: DashaPeriod) {
  return planetName(period.lords[period.lords.length - 1], "en");
}

function drawDashaTable(
  pdf: InstanceType<JsPdfConstructor>,
  title: string,
  rows: DashaPeriod[],
  activePeriod: DashaPeriod | null,
  timezone: string,
  y: number,
) {
  pdfSectionTitle(pdf, title, 12, y);
  const startY = y + 4;
  const columns = [
    { label: "Lord", width: 44 },
    { label: "Start Date", width: 48 },
    { label: "End Date", width: 48 },
    { label: "Duration", width: 46 },
  ];
  const rowHeight = 6.5;
  const totalWidth = columns.reduce((sum, column) => sum + column.width, 0);
  pdf.setFillColor(78, 70, 65);
  pdf.rect(12, startY, totalWidth, 7, "F");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(6);
  pdf.setTextColor(255, 255, 255);
  let columnX = 12;
  columns.forEach((column) => {
    pdfText(pdf, column.label, columnX + 2, startY + 4.7);
    columnX += column.width;
  });

  rows.forEach((period, index) => {
    const rowY = startY + 7 + index * rowHeight;
    const isActive = Boolean(activePeriod && period.start.getTime() === activePeriod.start.getTime() && period.end.getTime() === activePeriod.end.getTime());
    const rowColor: [number, number, number] = isActive
      ? [253, 242, 236]
      : index % 2 === 0 ? [255, 255, 255] : [250, 248, 245];
    pdf.setFillColor(...rowColor);
    pdf.setDrawColor(231, 229, 228);
    pdf.rect(12, rowY, totalWidth, rowHeight, "FD");
    const years = (period.end.getTime() - period.start.getTime()) / (365.2425 * 86_400_000);
    const values = [
      dashaLord(period),
      resolveDashaTimezoneDate(period.start, timezone),
      resolveDashaTimezoneDate(period.end, timezone),
      `${years.toFixed(1)} years`,
    ];
    columnX = 12;
    values.forEach((value, columnIndex) => {
      pdf.setFont("helvetica", isActive ? "bold" : "normal");
      pdf.setFontSize(6);
      pdf.setTextColor(isActive ? 159 : 41, isActive ? 69 : 37, isActive ? 44 : 36);
      pdfText(pdf, value, columnX + 2, rowY + 4.5);
      columnX += columns[columnIndex].width;
    });
  });
  return startY + 7 + rows.length * rowHeight;
}

export async function exportKundaliPdf(input: KundaliExportInput, JsPDF: JsPdfConstructor) {
  const [primary, companion] = await Promise.all([
    rasterizeSvg(input.primarySvg),
    rasterizeSvg(input.companionSvg),
  ]);
  const summary = createReportSummary(input);
  const pdf = new JsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  pdf.setProperties({ title: `${input.chartName} - Kundali Report`, subject: "Project Celestia Kundali report" });

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8);
  pdf.setTextColor(159, 69, 44);
  pdfText(pdf, "PROJECT CELESTIA", 12, 13);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(7);
  pdf.setTextColor(120, 113, 108);
  pdfText(pdf, "jyotishi.tech", 198, 13, { align: "right" });
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(13);
  pdf.setTextColor(28, 25, 23);
  pdfText(pdf, input.chartName, 12, 22);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(6.7);
  pdf.setTextColor(68, 64, 60);
  pdfText(pdf, profileBirthDetails(input.profile), 12, 29);
  const place = `${input.profile.city || "Coordinates"} · ${formatCoordinates(input.profile)}`;
  pdfText(pdf, place, 12, 34);

  const configLines = [
    `Zodiac: ${input.activeData.input.zodiacMode === "tropical" ? "Western · Sayana" : "Vedic · Nirayana"} · Ayanamsa: ${input.activeData.ayanamsa.name}`,
    `Bhava Cusps: ${input.houseCusps} · Node Mode: ${input.activeData.input.nodeType === "true" ? "True Node" : "Mean Node"}`,
    `Reference Lagna: ${input.primaryReference} / ${input.companionReference}${input.overlayTransits ? ` · Transit: ${input.transitTimestamp}` : ""}`,
  ];
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(6.1);
  pdf.setTextColor(87, 83, 78);
  configLines.forEach((line, index) => pdfText(pdf, line, 12, 41 + index * 4));
  drawPdfPanchang(pdf, input, 54);

  pdfSectionTitle(pdf, `Active Charts · ${input.chartMode === "transit" ? "Live Moment" : "Birth Chart"}`, 12, 75);
  const imageY = 79;
  const imageSize = 82;
  const primaryImage = await loadSvgImageFromDataUrl(primary.dataUrl);
  const companionImage = await loadSvgImageFromDataUrl(companion.dataUrl);
  const imageBoxes = [
    { x: 14, title: input.primaryChartTitle, image: primaryImage },
    { x: 112, title: input.companionChartTitle, image: companionImage },
  ];
  imageBoxes.forEach(({ x, title, image }) => {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(6.5);
    pdf.setTextColor(41, 37, 36);
    pdfText(pdf, title, x, 78);
    const scale = Math.min(imageSize / image.naturalWidth, imageSize / image.naturalHeight);
    const drawWidth = image.naturalWidth * scale;
    const drawHeight = image.naturalHeight * scale;
    pdf.addImage(image.src, "PNG", x + (imageSize - drawWidth) / 2, imageY, drawWidth, drawHeight, undefined, "FAST");
  });

  drawPdfSummary(pdf, input, 163);
  pdfSectionTitle(pdf, "Planetary Positions", 12, 185);
  drawPlanetTable(pdf, input.activeData, 188);
  drawPdfFooter(pdf, 1);

  pdf.addPage("a4", "portrait");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(13);
  pdf.setTextColor(28, 25, 23);
  pdfText(pdf, "Vimshottari Dasha & Chart Notes", 12, 17);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(7);
  pdf.setTextColor(120, 113, 108);
  pdfText(pdf, `${input.chartName} · ${input.profile.name || "Unnamed chart"}`, 12, 23);

  const dasha = summary.dasha;
  if (dasha?.path.length) {
    const boxY = 30;
    pdf.setFillColor(253, 242, 236);
    pdf.setDrawColor(231, 208, 197);
    pdf.roundedRect(12, boxY, 186, 36, 2, 2, "FD");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(159, 69, 44);
    pdfText(pdf, "Current Active Dasha", 17, boxY + 8);
    dasha.path.slice(0, 3).forEach((period, index) => {
      const lord = dashaLord(period);
      const label = ["Mahadasha", "Antardasha", "Pratyantardasha"][index];
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(6.8);
      pdf.setTextColor(41, 37, 36);
      pdfText(pdf, `${label}: ${lord}`, 17, boxY + 16 + index * 6);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(6.3);
      pdf.setTextColor(68, 64, 60);
      pdfText(pdf, formatPeriodRange(period, input.profile.timezone), 65, boxY + 16 + index * 6);
    });
  } else {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.setTextColor(120, 113, 108);
    pdfText(pdf, "Vimshottari periods are unavailable without a calculated birth Moon.", 12, 35);
  }

  let y = 75;
  if (dasha?.timeline.length) {
    const activeMaha = dasha.activeMahadasha;
    const activeAntar = dasha.activeAntardasha;
    y = drawDashaTable(pdf, "Full Vimshottari Mahadasha Timeline", dasha.timeline, activeMaha, input.profile.timezone, y) + 8;
    if (activeMaha) {
      y = drawDashaTable(pdf, `Antardasha Breakdown · ${dashaLord(activeMaha)} Mahadasha`, dasha.antardashas, activeAntar, input.profile.timezone, y);
    }
  }

  if (input.profile.notes.trim()) {
    const notesTop = Math.min(y + 8, 226);
    const noteHeight = Math.max(26, 274 - notesTop);
    pdf.setDrawColor(231, 229, 228);
    pdf.setFillColor(250, 248, 245);
    pdf.roundedRect(12, notesTop, 186, noteHeight, 2, 2, "FD");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(41, 37, 36);
    pdfText(pdf, "Chart Notes", 17, notesTop + 8);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.setTextColor(68, 64, 60);
    const lines = pdfWrappedLines(pdf, input.profile.notes, 176);
    const maxLines = Math.max(1, Math.floor((noteHeight - 14) / 3.5));
    const visibleLines = lines.slice(0, maxLines);
    if (visibleLines.length < lines.length && visibleLines.length) {
      visibleLines[visibleLines.length - 1] = `${visibleLines[visibleLines.length - 1].slice(0, -1)}…`;
    }
    pdfText(pdf, visibleLines, 17, notesTop + 15);
  }

  drawPdfFooter(pdf, 2);
  pdf.save(safeFilename(input.chartName, "kundali-report.pdf"));
}
