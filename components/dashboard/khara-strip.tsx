import type { CelestialLanguage } from "@/lib/kundali-types";
import { signName } from "@/lib/astrology/localization";
import { SIGNS } from "@/components/charts/chart-display-helpers";
import TwinInfoStrip from "@/components/dashboard/twin-info-strip";

type KharaPoints = {
  name: string;
  navamsaSign: number;
  sixtyFourthNavamsaSign: number;
  drekkanaSign: number;
  twentySecondDrekkanaSign: number;
};

export default function KharaStrip({ points, language }: { points: KharaPoints[]; language: CelestialLanguage }) {
  const cells = points.flatMap((point) => [
    {
      label: "64th D9",
      group: point.name,
      derivation: `64th Navamsha: 4th from ${signName(SIGNS[point.navamsaSign], language)} D9`,
      sign: point.sixtyFourthNavamsaSign,
    },
    {
      label: "22nd D3",
      group: point.name,
      derivation: `22nd Drekkana: 8th from ${signName(SIGNS[point.drekkanaSign], language)} D3`,
      sign: point.twentySecondDrekkanaSign,
    },
  ]);

  return (
    <TwinInfoStrip
      ariaLabel="Khara positions"
      title="Khara Positions"
      meta={<span className="whitespace-nowrap text-[11px] font-medium text-stone-500">64th Navamsha · 22nd Drekkana</span>}
    >
      <div className="grid min-h-9 grid-cols-2 sm:grid-cols-4 sm:divide-x sm:divide-stone-200/80">
        {cells.map(({ group, label, derivation, sign }, index) => {
          const signLabel = signName(SIGNS[sign], language);
          const mobileDividerClass = [
            "border-r border-b border-stone-200/80 sm:border-0",
            "border-b border-stone-200/80 sm:border-b-0",
            "border-r border-stone-200/80 sm:border-0",
            "",
          ][index];
          const paddingClass = [
            "pl-0 pr-3 sm:pl-0",
            "pl-3 pr-2",
            "pl-0 pr-3 sm:pl-3",
            "pl-3 pr-0",
          ][index];

          return (
            <div
              key={`${group}-${label}`}
              title={derivation}
              aria-label={`${group} ${label}: ${signLabel}. ${derivation}`}
              className={`flex min-w-0 flex-col justify-center ${paddingClass} ${mobileDividerClass}`}
            >
              <span className="text-[11px] font-medium uppercase leading-[14px] tracking-wide text-stone-500">{group}</span>
              <span className="truncate text-sm font-semibold leading-tight text-stone-900" title={derivation}>{signLabel}</span>
              <span className="text-[11px] font-normal leading-4 text-stone-500">{label}</span>
            </div>
          );
        })}
      </div>
    </TwinInfoStrip>
  );
}
