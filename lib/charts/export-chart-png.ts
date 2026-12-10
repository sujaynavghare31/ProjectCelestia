export interface ChartPngMetadata {
  chartName: string;
  birthDetails: string;
  chartTitle: string;
  filename: string;
}

function inlineComputedStyles(source: SVGSVGElement, clone: SVGSVGElement) {
  const sourceNodes = [source, ...source.querySelectorAll<SVGElement>("*")];
  const cloneNodes = [clone, ...clone.querySelectorAll<SVGElement>("*")];

  sourceNodes.forEach((sourceNode, index) => {
    const cloneNode = cloneNodes[index];
    if (!cloneNode) return;
    const computed = window.getComputedStyle(sourceNode);
    for (let propertyIndex = 0; propertyIndex < computed.length; propertyIndex += 1) {
      const property = computed.item(propertyIndex);
      cloneNode.style.setProperty(property, computed.getPropertyValue(property));
    }
  });
}

function loadSvgImage(svgUrl: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The chart SVG could not be rendered for export."));
    image.src = svgUrl;
  });
}

function fitText(context: CanvasRenderingContext2D, text: string, maxWidth: number) {
  if (context.measureText(text).width <= maxWidth) return text;
  let shortened = text;
  while (shortened.length > 1 && context.measureText(`${shortened}…`).width > maxWidth) {
    shortened = shortened.slice(0, -1);
  }
  return `${shortened}…`;
}

function canvasToPng(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("The chart image could not be encoded as PNG."));
    }, "image/png");
  });
}

export async function exportChartPng(svg: SVGSVGElement, metadata: ChartPngMetadata): Promise<void> {
  const bounds = svg.getBoundingClientRect();
  const viewBox = svg.viewBox.baseVal;
  const width = bounds.width || svg.width.baseVal.value || viewBox.width;
  const height = bounds.height || svg.height.baseVal.value || viewBox.height;
  if (!width || !height) throw new Error("The chart has no measurable dimensions to export.");

  const clone = svg.cloneNode(true) as SVGSVGElement;
  inlineComputedStyles(svg, clone);
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));
  clone.style.width = `${width}px`;
  clone.style.height = `${height}px`;

  const svgBlob = new Blob([new XMLSerializer().serializeToString(clone)], {
    type: "image/svg+xml;charset=utf-8",
  });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const image = await loadSvgImage(svgUrl);
    const padding = 28;
    const headerHeight = 68;
    const footerHeight = 34;
    const cardWidth = width + padding * 2;
    const cardHeight = headerHeight + height + footerHeight;
    const scale = 2;
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(cardWidth * scale);
    canvas.height = Math.ceil(cardHeight * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("The browser could not create a canvas for chart export.");

    context.scale(scale, scale);
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, cardWidth, cardHeight);
    context.strokeStyle = "#e7e5e4";
    context.lineWidth = 1;
    context.strokeRect(0.5, 0.5, cardWidth - 1, cardHeight - 1);

    context.fillStyle = "#1c1917";
    context.font = "600 15px Inter, system-ui, sans-serif";
    context.textAlign = "left";
    context.fillText(fitText(context, metadata.chartName, width * 0.66), padding, 27);
    context.textAlign = "right";
    context.fillStyle = "#57534e";
    context.font = "600 12px Inter, system-ui, sans-serif";
    context.fillText(fitText(context, metadata.chartTitle, width * 0.3), cardWidth - padding, 27);
    context.textAlign = "left";
    context.fillStyle = "#78716c";
    context.font = "11px Inter, system-ui, sans-serif";
    context.fillText(fitText(context, metadata.birthDetails, width), padding, 48);
    context.drawImage(image, padding, headerHeight, width, height);

    context.textAlign = "right";
    context.fillStyle = "#78716c";
    context.font = "10px Inter, system-ui, sans-serif";
    context.fillText("jyotishi.tech · Project Celestia", cardWidth - padding, cardHeight - 13);

    const png = await canvasToPng(canvas);
    const downloadUrl = URL.createObjectURL(png);
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = metadata.filename;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}
