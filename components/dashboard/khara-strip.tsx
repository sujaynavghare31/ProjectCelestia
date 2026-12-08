import type { CelestialLanguage } from "@/lib/kundali-types";
import { signName } from "@/lib/astrology/localization";
import { SIGNS } from "@/components/charts/chart-display-helpers";

type KharaPoints = {
  name: string;
  navamsaSign: number;
  sixtyFourthNavamsaSign: number;
  drekkanaSign: number;
  twentySecondDrekkanaSign: number;
};

export default function KharaStrip({ points, language }: { points: KharaPoints[]; language: CelestialLanguage }) {
  return (
    <section aria-label="Khara positions" className="mx-3 mb-2 rounded-lg border border-stone-200/70 bg-stone-50/80 px-3 py-1.5 dark:border-stone-700 dark:bg-stone-900/40">
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
        <h2 className="text-[11px] font-semibold text-stone-800 dark:text-stone-200">Khara positions</h2>
        <p className="text-[9px] text-muted-foreground">64th Navamsha &amp; 22nd Drekkana</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {points.map((point) => (
          <div key={point.name} className="min-w-0">
            <h3 className="mb-0.5 text-[10px] font-semibold text-stone-700 dark:text-stone-300">{point.name}</h3>
            <dl className="space-y-0.5">
              {[
                { label: "64th Navamsha", source: `4th from ${signName(SIGNS[point.navamsaSign], language)} D9`, sign: point.sixtyFourthNavamsaSign },
                { label: "22nd Drekkana", source: `8th from ${signName(SIGNS[point.drekkanaSign], language)} D3`, sign: point.twentySecondDrekkanaSign },
              ].map(({ label, source, sign }) => (
                <div key={label} className="flex min-w-0 items-center justify-between gap-1">
                  <div className="min-w-0">
                    <dt className="truncate text-[9px] font-medium leading-tight text-stone-700 dark:text-stone-300">{label}</dt>
                    <dd className="truncate text-[8px] leading-tight text-muted-foreground" title={source}>{source}</dd>
                  </div>
                  <dd className="inline-flex shrink-0 rounded-full bg-[#FBE9E1] px-2 py-0.5 text-[9px] font-semibold text-[#A9472A] dark:bg-[#C05A3A]/15 dark:text-orange-200">
                    {signName(SIGNS[sign], language)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}
