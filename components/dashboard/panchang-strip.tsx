import type { CelestialLanguage, PlanetPosition } from "@/lib/kundali-types";
import { getPanchang } from "@/lib/astrology/panchang";
import { formatBirthDate } from "@/components/charts/chart-display-helpers";

export function PanchangStrip({ date, planets, language = "en" }: { date: string; planets: PlanetPosition[]; language?: CelestialLanguage }) {
  const panchang = getPanchang(date, planets, language);
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T12:00:00`) : null;
  const formattedDate = parsedDate && !Number.isNaN(parsedDate.getTime())
    ? parsedDate.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    : formatBirthDate(date);
  const cells = [
    { label: "Vara", value: panchang?.weekday ?? "—" },
    { label: "Tithi", value: panchang?.tithi ?? "—" },
    { label: "Nakshatra", value: panchang?.nakshatra ?? "—" },
    { label: "Yoga", value: panchang?.yoga ?? "—" },
    { label: "Karana", value: panchang?.karana ?? "—" },
  ];
  return (
    <section
      aria-label="Birth Panchang"
      className="grid w-full grid-cols-2 divide-y divide-stone-200/70 overflow-hidden rounded-xl border border-stone-200/75 bg-stone-50/90 text-foreground sm:grid-cols-3 sm:divide-y-0 lg:grid-cols-6 lg:divide-x dark:divide-stone-800 dark:border-stone-800 dark:bg-stone-900/60"
    >
      <div className="flex min-w-0 flex-col justify-center gap-0.5 bg-[#FDF2EC]/70 px-3.5 py-2 dark:bg-[#C05A3A]/10">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">Panchang</span>
        <span className="text-[13px] font-semibold leading-4 text-stone-900 dark:text-stone-100">{formattedDate}</span>
      </div>
      {cells.map(({ label, value }) => (
        <div key={label} className="flex min-w-0 flex-col justify-center gap-0.5 px-3.5 py-2">
          <span className="text-[10px] font-medium uppercase tracking-wider text-stone-500 dark:text-stone-400">{label}</span>
          <span className="text-[13px] font-semibold leading-4 text-stone-900 dark:text-stone-100">{value}</span>
        </div>
      ))}
    </section>
  );
}
