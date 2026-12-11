"use client";

import dynamic from "next/dynamic";
import { memo, type ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import TabErrorBoundary from "@/components/ui/tab-error-boundary";
import CelestiaLoader from "@/components/ui/CelestiaLoader";
import { SvgChart } from "@/components/charts/kundali-svg-chart";
import {
  STRENGTH_SUBTABS,
  type DashboardTab,
  type DashaLagnaMode,
  type DashaSeed,
  type DashaSystem,
  type StrengthSubtab,
} from "@/components/dashboard/dashboard-tabs-config";
import type {
  ChartStyle,
  CelestialLanguage,
  EphemerisResponse,
  MidpointPreferences,
  ViewPreferences,
  ZodiacMode,
} from "@/lib/kundali-types";
import type { BirthProfile } from "@/lib/kundali-store";
import type { createMidpointReport } from "@/lib/astrology/midpoint-chart";

const KPAstrology = dynamic(() => import("@/components/kp/KpTab"), {
  loading: () => <CelestiaLoader label="Computing KP Sub-Lords…" sublabel="Preparing Krishnamurti chart analysis…" tone="dashboard" />,
});
const JaiminiDashboard = dynamic(() => import("@/src/components/jaimini/JaiminiDashboard"), {
  loading: () => <CelestiaLoader label="Computing Jaimini Karakas…" sublabel="Preparing Chara Dasha analysis…" tone="dashboard" />,
});
const SecondaryProgressionTab = dynamic(() => import("@/components/dashboard-tabs/secondary-progression-tab"), {
  ssr: false,
  loading: () => <CelestiaLoader label="Calculating secondary progressions…" sublabel="Preparing progressed and natal charts…" tone="dashboard" />,
});
const ReturnsTab = dynamic(() => import("@/components/returns/ReturnsTab"), {
  ssr: false,
  loading: () => <CelestiaLoader label="Opening returns…" sublabel="Preparing Tithi Pravesh, Tajik and solar return…" tone="dashboard" />,
});
const JamakkolTab = dynamic(() => import("@/components/dashboard-tabs/jamakkol-tab"), {
  ssr: false,
  loading: () => (
    <div role="status" className="grid min-h-48 place-items-center rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
      <span className="inline-flex items-center gap-2"><LoaderCircle aria-hidden="true" className="size-4 animate-spin" />Loading Jamakkol…</span>
    </div>
  ),
});
const VedicHoraryTab = dynamic(() => import("@/components/dashboard-tabs/vedic-horary-tab"), {
  ssr: false,
  loading: () => (
    <div role="status" className="grid min-h-48 place-items-center rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
      <span className="inline-flex items-center gap-2"><LoaderCircle aria-hidden="true" className="size-4 animate-spin" />Loading Vedic Horary…</span>
    </div>
  ),
});
const ShodashvargaTab = dynamic(() => import("@/components/dashboard-tabs/shodashvarga-tab"), {
  loading: () => <CelestiaLoader label="Preparing Vargas…" sublabel="Loading the divisional chart views…" tone="dashboard" />,
});
const NadiBtrTab = dynamic(() => import("@/src/components/nadi/NadiBtrTab"), {
  loading: () => <CelestiaLoader label="Preparing Nadi & BTR…" sublabel="Loading Kunda Lagna and Nadi tools…" tone="dashboard" />,
});
const DashaTab = dynamic(() => import("@/components/dashboard-tabs/DashaDashboard"), {
  loading: () => <CelestiaLoader label="Preparing Dasha Systems…" sublabel="Loading planetary period calculations…" tone="dashboard" />,
});
const AspectsTab = dynamic(() => import("@/components/dashboard-tabs/aspects-tab"), {
  loading: () => <CelestiaLoader label="Mapping Drishti & Aspects…" sublabel="Preparing planetary aspect analysis…" tone="dashboard" />,
});
const MidpointsTab = dynamic(() => import("@/components/dashboard-tabs/midpoints-tab"), {
  loading: () => <CelestiaLoader label="Computing Midpoints…" sublabel="Mapping midpoint activations…" tone="dashboard" />,
});
const MyDashboard = dynamic(() => import("@/components/dashboard-tabs/my-dashboard"));
const AshtakavargaTab = dynamic(() => import("@/components/dashboard-tabs/ashtakavarga-tab"), {
  loading: () => <CelestiaLoader label="Calculating Ashtakavarga…" sublabel="Loading bindu tables and strengths…" tone="dashboard" />,
});
const AshtakavargaKundli = dynamic(() => import("@/components/dashboard-tabs/ashtakavarga-kundli"));
const AshtakavargaAdvanced = dynamic(() => import("@/components/dashboard-tabs/ashtakavarga-advanced"));
const EssentialDignitiesCard = dynamic(() => import("@/components/dashboard-tabs/essential-dignities-card"));
const StrengthAnalysisTab = dynamic(() => import("@/components/dashboard-tabs/strength-analysis-tab"), {
  loading: () => <CelestiaLoader label="Calculating planetary strength…" sublabel="Preparing Shadbala and Bhavabala tables…" tone="dashboard" />,
});
const ResidentialStrengthTab = dynamic(() => import("@/components/dashboard-tabs/residential-strength-tab"), {
  loading: () => <CelestiaLoader label="Calculating residential strength…" sublabel="Preparing madhya and chalit charts…" tone="dashboard" />,
});
const GrahaYuddhaTab = dynamic(() => import("@/components/dashboard-tabs/core-extras").then((module) => module.GrahaYuddhaTab));
const SphutaTab = dynamic(() => import("@/components/dashboard-tabs/core-extras").then((module) => module.SphutaTab));
const SarvatobhadraTab = dynamic(() => import("@/components/dashboard-tabs/core-extras").then((module) => module.SarvatobhadraTab));
const SolarArcTab = dynamic(() => import("@/components/dashboard-tabs/solar-arc-tab"), { ssr: false });
const PredictionTab = dynamic(() => import("@/components/dashboard-tabs/prediction-tab"), {
  loading: () => <CelestiaLoader label="Preparing Prediction…" sublabel="Loading chart indicators…" tone="dashboard" />,
});
const TransitCalendarTab = dynamic(() => import("@/components/dashboard-tabs/transit-calendar-tab"), {
  loading: () => <CelestiaLoader label="Loading Transit Calendar…" sublabel="Preparing planetary transit windows…" tone="calendar" />,
});

type RetainedTabProps = { active: boolean; retained: boolean; children: ReactNode };

export function retainedTabPropsEqual(previous: RetainedTabProps, next: RetainedTabProps) {
  if (!previous.active && !next.active) return true;
  if (!previous.active && next.active) return false;
  return previous.active === next.active
    && previous.retained === next.retained
    && previous.children === next.children;
}

export const RetainedTab = memo(
  function RetainedTab({ active, retained, children }: RetainedTabProps) {
    return <div hidden={!active}>{retained && <TabErrorBoundary>{children}</TabErrorBoundary>}</div>;
  },
  retainedTabPropsEqual,
);

export type SecondaryTabsAnalysisContext = {
  profile: BirthProfile;
  chartProfile: BirthProfile;
  data: EphemerisResponse | null;
  displayData: EphemerisResponse | null;
  transitData: EphemerisResponse | null;
  chartMode: "transit" | "birth";
  transitDate: string;
  transitTime: string;
  transitMode: "current" | "specific";
  chartStyle: ChartStyle;
  language: CelestialLanguage;
  viewPreferences: ViewPreferences;
  overlayTransits: boolean;
  loading: boolean;
  error: string | null;
  displayLoading: boolean;
  displayError: string | null;
  transitLoading: boolean;
  transitError: string | null;
  referenceHouseNumber: number;
  midpointReport: ReturnType<typeof createMidpointReport> | null;
  midpointPreferences: MidpointPreferences;
  midpointUnavailableReason: string | null;
  decimalDegrees: boolean;
  strengthSubtab: StrengthSubtab;
  dashaSystem: DashaSystem;
  dashaSeed: DashaSeed;
  dashaLagnaMode: DashaLagnaMode;
  carterZodiac: "sayana" | "nirayanaA" | "nirayanaB";
  ayanamsa: string;
  zodiacMode: ZodiacMode;
  customAyanamsaDegrees: number;
  nodeType: "true" | "mean";
  shodashvargaCharts: Array<{
    id: string;
    label: string;
    description: string;
    group: "Primary" | "Divisional" | "Higher";
  }>;
};

export type SecondaryTabsCallbacks = {
  onCalculateBirthChart: () => void;
  onChartStyleChange: (style: ChartStyle) => void;
  onAdjustSeconds: (seconds: number) => void;
  onMidpointPreferencesChange: (preferences: MidpointPreferences) => void;
  onStrengthSubtabChange: (subtab: StrengthSubtab) => void;
  onDashaSystemChange: (system: DashaSystem) => void;
  onDashaSeedChange: (seed: DashaSeed) => void;
  onDashaLagnaModeChange: (mode: DashaLagnaMode) => void;
};

export default function SecondaryTabsHost({
  dashboardTab,
  visitedTabs,
  myDashboardEnabled,
  analysisContext,
  callbacks,
}: {
  dashboardTab: DashboardTab;
  visitedTabs: Set<DashboardTab>;
  myDashboardEnabled: boolean;
  analysisContext: SecondaryTabsAnalysisContext;
  callbacks: SecondaryTabsCallbacks;
}) {
  const context = analysisContext;
  return (
    <>
      <RetainedTab active={dashboardTab === "kp"} retained={visitedTabs.has("kp")}>
        {visitedTabs.has("kp") && (
          <KPAstrology
            profile={context.chartProfile}
            language={context.language}
            viewPreferences={context.viewPreferences}
            ChartRenderer={SvgChart}
            active={dashboardTab === "kp"}
            liveMode={context.chartMode === "transit"}
          />
        )}
      </RetainedTab>
      <RetainedTab active={dashboardTab === "jaimini"} retained={visitedTabs.has("jaimini")}>
        {visitedTabs.has("jaimini") && (
          <JaiminiDashboard
            profile={context.chartProfile}
            data={context.chartMode === "birth" ? context.data : null}
            chartMode={context.chartMode}
            loading={context.loading}
            error={context.error}
            onCalculateBirthChart={callbacks.onCalculateBirthChart}
            chartStyle={context.chartStyle}
            onChartStyleChange={callbacks.onChartStyleChange}
            viewPreferences={context.viewPreferences}
            language={context.language}
            ChartRenderer={SvgChart}
          />
        )}
      </RetainedTab>
      <RetainedTab active={dashboardTab === "secondary-progression"} retained={visitedTabs.has("secondary-progression")}>
        {visitedTabs.has("secondary-progression") && (
          <SecondaryProgressionTab
            data={context.data}
            chartStyle={context.chartStyle}
            language={context.language}
            preferences={context.viewPreferences}
            ChartRenderer={SvgChart}
          />
        )}
      </RetainedTab>
      <RetainedTab active={dashboardTab === "returns"} retained={visitedTabs.has("returns")}>
        {visitedTabs.has("returns") && <ReturnsTab />}
      </RetainedTab>
      <RetainedTab active={dashboardTab === "jamakkol"} retained={visitedTabs.has("jamakkol")}>
        {visitedTabs.has("jamakkol") && (
          <JamakkolTab
            profile={context.chartProfile}
            data={context.chartMode === "transit" ? context.transitData : context.data}
            chartMode={context.chartMode}
            transitDate={context.transitDate}
            transitTime={context.transitTime}
            transitMode={context.transitMode}
          />
        )}
      </RetainedTab>
      <RetainedTab active={dashboardTab === "vedic-horary"} retained={visitedTabs.has("vedic-horary")}>
        {visitedTabs.has("vedic-horary") && (
          <VedicHoraryTab
            active={dashboardTab === "vedic-horary"}
            profile={context.chartProfile}
            chartStyle={context.chartStyle}
            viewPreferences={context.viewPreferences}
            ChartRenderer={SvgChart}
          />
        )}
      </RetainedTab>
      <RetainedTab active={dashboardTab === "vargas"} retained={visitedTabs.has("vargas")}>
        {visitedTabs.has("vargas") && (
          <ShodashvargaTab
            data={context.displayData}
            charts={context.shodashvargaCharts}
            chartMode={context.chartMode}
            chartStyle={context.chartStyle}
            referenceHouse={context.referenceHouseNumber}
            language={context.language}
            preferences={context.viewPreferences}
            overlay={context.chartMode === "birth" && context.overlayTransits ? context.transitData?.planets : undefined}
            showTransitLabels={context.chartMode === "transit" && context.overlayTransits}
            loading={context.displayLoading}
            error={context.displayError}
            ChartRenderer={SvgChart}
          />
        )}
      </RetainedTab>
      <RetainedTab active={dashboardTab === "nadi"} retained={visitedTabs.has("nadi")}>
        {visitedTabs.has("nadi") && (context.displayData
          ? <NadiBtrTab ascendant={context.displayData.ascendant} planets={context.displayData.planets} time={context.displayData.input.time} chartInput={context.displayData.input} onAdjustSeconds={context.chartMode === "birth" ? callbacks.onAdjustSeconds : undefined} />
          : <div className="grid min-h-48 place-items-center rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">{context.displayLoading ? "Calculating chart…" : context.displayError ?? "Calculate a chart first."}</div>)}
      </RetainedTab>
      <RetainedTab active={dashboardTab === "dasha"} retained={visitedTabs.has("dasha")}>
        {visitedTabs.has("dasha") && (
          <DashaTab
            active={dashboardTab === "dasha"}
            data={context.data}
            system={context.dashaSystem}
            onSystemChange={callbacks.onDashaSystemChange}
            seed={context.dashaSeed}
            onSeedChange={callbacks.onDashaSeedChange}
            lagnaMode={context.dashaLagnaMode}
            onLagnaModeChange={callbacks.onDashaLagnaModeChange}
          />
        )}
      </RetainedTab>
      <RetainedTab active={dashboardTab === "aspects"} retained={visitedTabs.has("aspects")}>
        {visitedTabs.has("aspects") && (
          <AspectsTab data={context.displayData} language={context.language} useSignIcons={context.viewPreferences.useSignIcons} />
        )}
      </RetainedTab>
      <RetainedTab active={dashboardTab === "midpoints"} retained={visitedTabs.has("midpoints")}>
        {visitedTabs.has("midpoints") && (
          <MidpointsTab
            report={context.midpointReport}
            preferences={context.midpointPreferences}
            onPreferencesChange={callbacks.onMidpointPreferencesChange}
            decimal={context.decimalDegrees}
            unavailableReason={context.midpointUnavailableReason}
          />
        )}
      </RetainedTab>
      <RetainedTab active={dashboardTab === "my"} retained={visitedTabs.has("my") && myDashboardEnabled}>
        {visitedTabs.has("my") && myDashboardEnabled && (
          <MyDashboard data={context.displayData} Chart={SvgChart} language={context.language} preferences={context.viewPreferences} carterZodiac={context.carterZodiac} />
        )}
      </RetainedTab>
      <RetainedTab active={dashboardTab === "ashtakavarga"} retained={visitedTabs.has("ashtakavarga")}>
        {visitedTabs.has("ashtakavarga") && (
          <div className="space-y-5">
            <div role="tablist" aria-label="Ashtakavarga and strength" className="flex flex-wrap gap-1 rounded-xl border border-border bg-card p-1 shadow-sm">
              {STRENGTH_SUBTABS.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={context.strengthSubtab === id} onClick={() => callbacks.onStrengthSubtabChange(id)} className={`rounded-lg px-3 py-2 text-xs ${context.strengthSubtab === id ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}>{label}</button>)}
            </div>
            {context.strengthSubtab === "ashtakavarga" && (
              <>
                <AshtakavargaTab data={context.displayData} language={context.language} useSignIcons={context.viewPreferences.useSignIcons} />
                {context.displayData && <section className="rounded-xl border border-border bg-card p-4 shadow-sm"><h3 className="mb-2 text-sm font-semibold">Ashtakavarga kundli (bindus only)</h3><AshtakavargaKundli data={context.displayData} style={context.chartStyle === "south" ? "south" : "diamond"} /></section>}
                {context.displayData && <AshtakavargaAdvanced data={context.displayData} />}
              </>
            )}
            {context.strengthSubtab === "dignities" && <EssentialDignitiesCard data={context.displayData} />}
            {context.strengthSubtab === "residential" && (
              <ResidentialStrengthTab data={context.displayData} chartStyle={context.chartStyle} language={context.language} preferences={context.viewPreferences} ChartRenderer={SvgChart} />
            )}
            {context.strengthSubtab !== "ashtakavarga" && context.strengthSubtab !== "dignities" && context.strengthSubtab !== "residential" && <StrengthAnalysisTab data={context.displayData} section={context.strengthSubtab} />}
          </div>
        )}
      </RetainedTab>
      <RetainedTab active={dashboardTab === "yuddha"} retained={visitedTabs.has("yuddha")}>
        {visitedTabs.has("yuddha") && context.displayData && <GrahaYuddhaTab data={context.displayData} language={context.language} />}
      </RetainedTab>
      <RetainedTab active={dashboardTab === "sphuta"} retained={visitedTabs.has("sphuta")}>
        {visitedTabs.has("sphuta") && context.displayData && <SphutaTab data={context.displayData} Chart={SvgChart} language={context.language} preferences={context.viewPreferences} />}
      </RetainedTab>
      <RetainedTab active={dashboardTab === "sbc"} retained={visitedTabs.has("sbc")}>
        {visitedTabs.has("sbc") && context.displayData && <SarvatobhadraTab data={context.displayData} />}
      </RetainedTab>
      <RetainedTab active={dashboardTab === "solar-arc"} retained={visitedTabs.has("solar-arc")}>
        {visitedTabs.has("solar-arc") && (
          <SolarArcTab data={context.data} chartStyle={context.chartStyle} language={context.language} preferences={context.viewPreferences} ChartRenderer={SvgChart} />
        )}
      </RetainedTab>
      <RetainedTab active={dashboardTab === "medical"} retained={visitedTabs.has("medical")}>
        {visitedTabs.has("medical") && (
          <PredictionTab
            data={context.data}
            transitData={context.transitData}
            chartMode={context.chartMode}
            transitLoading={context.transitLoading}
            transitError={context.transitError}
          />
        )}
      </RetainedTab>
      <RetainedTab active={dashboardTab === "transit-calendar"} retained={visitedTabs.has("transit-calendar")}>
        {visitedTabs.has("transit-calendar") && (
          <TransitCalendarTab
            natalPlanets={context.data?.planets ?? []}
            active={dashboardTab === "transit-calendar"}
            profile={context.profile}
            ayanamsa={context.ayanamsa}
            zodiacMode={context.zodiacMode}
            customAyanamsaDegrees={context.customAyanamsaDegrees}
            nodeType={context.nodeType}
          />
        )}
      </RetainedTab>
    </>
  );
}
