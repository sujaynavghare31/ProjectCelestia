import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import ChartControls from "../ChartControls";
import ChartCanvas from "./ChartCanvas";

describe("ChartCanvas", () => {
  it("keeps the expand action inside the chart canvas and reserves a clear corner", () => {
    const markup = renderToStaticMarkup(
      <ChartCanvas onExpand={vi.fn()}>
        <svg aria-label="Chart" />
      </ChartCanvas>,
    );

    expect(markup).toMatch(/<div data-chart-canvas="true"[^>]*>[\s\S]*<div data-chart-plot="true" class="absolute left-2\.5 right-11 top-11 bottom-2\.5">/);
    expect(markup).toMatch(/<div data-chart-canvas="true"[^>]*>[\s\S]*<button[^>]*aria-label="Expand chart"[^>]*title="Expand chart"[^>]*data-chart-expand-button="true"/);
    expect(markup).toContain("absolute top-2.5 right-2.5 z-10");
    expect(markup).toContain("h-8 w-8");
  });

  it("does not render a fullscreen control in the D1 toolbar", () => {
    const markup = renderToStaticMarkup(
      <ChartControls
        chartMode="birth"
        chartStyle="diamond"
        onChartStyleChange={vi.fn()}
        cuspSystem="placidus"
        onCuspSystemChange={vi.fn()}
        onChartStylePrefetch={vi.fn()}
        overlayTransits={false}
        onOverlayTransitsChange={vi.fn()}
        ascendantLabel="Aries rising"
        referenceName="Ascendant"
        onReferenceNameChange={vi.fn()}
        onOpenSettings={vi.fn()}
        transitDate="2026-12-12"
        transitTime="12:00"
        transitMode="current"
        onTransitDateChange={vi.fn()}
        onTransitTimeChange={vi.fn()}
        onTransitModeChange={vi.fn()}
      />,
    );

    expect(markup).toContain("Chart settings");
    expect(markup).not.toContain('aria-label="Expand chart"');
  });
});
