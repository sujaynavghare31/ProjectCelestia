import { describe, expect, it } from "vitest";
import type { DashaPeriodNode } from "@/lib/astrology/timing/DashaEngine";
import { getPreviewState, resetPreviewState } from "./DashaDashboard";

const period = (id: string, lord: string): DashaPeriodNode => ({
  id,
  name: "Maha Dasha",
  lord,
  start: "2026-01-01T00:00:00.000Z",
  end: "2036-01-01T00:00:00.000Z",
  durationYears: 10,
  yearLengthDays: 365.2425,
  reasons: [],
  subPeriods: [],
});

describe("Dasha preview state", () => {
  it("switches between preview and Now and resets cleanly", () => {
    const nowMaha = period("now-maha", "Sun");
    const nowAntar = { ...period("now-antar", "Jupiter"), name: "Antar Dasha" as const };
    const previewMaha = period("preview-maha", "Moon");
    const previewAntar = { ...period("preview-antar", "Rahu"), name: "Antar Dasha" as const };

    expect(getPreviewState(previewMaha, previewAntar, nowMaha, nowAntar)).toEqual({
      isPreview: true,
      maha: previewMaha,
      antar: previewAntar,
    });
    expect(getPreviewState(null, null, nowMaha, nowAntar)).toEqual({
      isPreview: false,
      maha: nowMaha,
      antar: nowAntar,
    });
    expect(resetPreviewState()).toEqual({ maha: null, antar: null });
  });
});
