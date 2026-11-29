"use client";

import { useMemo, useState } from "react";
import type { EphemerisResponse } from "@/lib/kundali-types";
import { calculateAshtakavarga, TARGET_NAMES } from "@/lib/astrology/ashtakavarga";
import { advancedAshtakavarga, kakshyaOf, KAKSHYA_LORDS, prastara, savAnalysis, type AvPlanet } from "@/src/lib/ashtakavarga/advanced";

const SHORT = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];
const SIGN_TINT = ["bg-rose-50/70", "bg-amber-50/70", "bg-sky-50/70", "bg-cyan-50/70"];
const short = (name: string) => (name === "Ascendant" ? "Lagna" : name);

function Card({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <h3 className="text-sm font-semibold">{title}</h3>
      {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
      <div className="mt-3 overflow-x-auto">{children}</div>
    </section>
  );
}

function SignHeader({ ascendantSign }: { ascendantSign: number }) {
  return (
    <thead className="bg-muted/50 text-[10px] text-muted-foreground">
      <tr>
        <th className="px-2 py-2 text-left">&nbsp;</th>
        {SHORT.map((sign, index) => <th key={sign} className={`px-1.5 py-2 ${SIGN_TINT[index % 4]}`}>{sign}<span className="block font-normal">H{((index - ascendantSign + 12) % 12) + 1}</span></th>)}
        <th className="px-2 py-2">Total</th>
      </tr>
    </thead>
  );
}

export default function AshtakavargaAdvanced({ data }: { data: EphemerisResponse }) {
  const [planet, setPlanet] = useState<AvPlanet>("Sun");
  const positions = useMemo(() => data.planets.map(({ name, sign }) => ({ name, sign })), [data.planets]);
  const ascendantSign = data.ascendant.sign;
  const bav = useMemo(() => calculateAshtakavarga(positions, { name: "Ascendant", sign: ascendantSign }), [positions, ascendantSign]);
  const reduced = useMemo(() => advancedAshtakavarga(bav.rows, positions), [bav.rows, positions]);
  const table = useMemo(() => prastara(planet, positions, ascendantSign), [planet, positions, ascendantSign]);
  const sav = savAnalysis(bav.sarvashtakavarga, ascendantSign);
  const reducedSav = Array.from({ length: 12 }, (_, sign) => reduced.reduce((sum, row) => sum + row.ekadhipatya[sign], 0));

  return (
    <div className="space-y-4">
      <Card title="Prastara Ashtakavarga · Kakshya" note="Contributors in kakshya order (each sign = 8 kakshyas of 3°45′: Saturn, Jupiter, Mars, Sun, Venus, Mercury, Moon, Lagna). A planet transiting a kakshya whose lord gave a bindu gives good results.">
        <div className="mb-2 flex flex-wrap gap-1">{TARGET_NAMES.map((name) => <button key={name} type="button" onClick={() => setPlanet(name)} className={`rounded-md px-2.5 py-1 text-xs ${planet === name ? "bg-primary text-primary-foreground" : "border border-border hover:bg-muted"}`}>{name}</button>)}</div>
        <table className="w-full min-w-[640px] border-collapse text-center text-xs">
          <SignHeader ascendantSign={ascendantSign} />
          <tbody className="divide-y divide-border">
            {table.rows.map((row, index) => (
              <tr key={row.contributor}>
                <th className="px-2 py-1.5 text-left font-medium">{index + 1}. {short(row.contributor)} <span className="font-normal text-muted-foreground">{(index * 3.75).toFixed(2)}°–{((index + 1) * 3.75).toFixed(2)}°</span></th>
                {row.cells.map((cell, sign) => <td key={sign} className={`px-1.5 py-1.5 ${cell ? "font-bold text-emerald-700" : "text-muted-foreground/50"}`}>{cell ? "●" : "·"}</td>)}
                <td className="px-2 py-1.5 font-semibold">{row.total}</td>
              </tr>
            ))}
            <tr className="bg-muted/30 font-semibold"><th className="px-2 py-1.5 text-left">BAV {planet}</th>{table.totals.map((value, sign) => <td key={sign} className="px-1.5 py-1.5">{value}</td>)}<td className="px-2 py-1.5">{table.totals.reduce((a, b) => a + b, 0)}</td></tr>
          </tbody>
        </table>
      </Card>

      <Card title="Natal planets · kakshya" note="Kakshya of each planet and whether its lord contributes a bindu to that planet's own BAV in that sign.">
        <table className="w-full min-w-[560px] text-left text-xs">
          <thead className="text-[10px] uppercase text-muted-foreground"><tr><th className="py-1.5">Planet</th><th>Sign · degree</th><th>Kakshya</th><th>Kakshya lord</th><th>Bindu from lord</th><th>BAV in sign</th><th>SAV in sign</th></tr></thead>
          <tbody className="divide-y divide-border">
            {data.planets.filter((p) => (TARGET_NAMES as readonly string[]).includes(p.name)).map((p) => {
              const k = kakshyaOf(p.longitude);
              const pr = prastara(p.name as AvPlanet, positions, ascendantSign);
              const gives = pr.rows[k.index].cells[p.sign] === 1;
              const own = bav.rows.find((row) => row.planet === p.name)?.bindus[p.sign] ?? 0;
              return <tr key={p.name} className={SIGN_TINT[p.sign % 4]}><th className="py-1.5 pl-1">{p.name}</th><td>{SHORT[p.sign]} {p.degree.toFixed(2)}°</td><td>{k.number}</td><td>{short(k.lord)}</td><td className={gives ? "font-semibold text-emerald-700" : "text-rose-700"}>{gives ? "Yes" : "No"}</td><td className={own >= 4 ? "font-semibold text-emerald-700" : "text-rose-700"}>{own}</td><td>{bav.sarvashtakavarga[p.sign]}</td></tr>;
            })}
          </tbody>
        </table>
      </Card>

      <Card title="Shodhana (reductions) · Shodhya Pinda" note="Trikona shodhana, then Ekadhipatya shodhana (BPHS). Shodhya pinda = Rashi pinda (× sign gunakara) + Graha pinda (× planet gunakara); used for longevity and transit timing.">
        <table className="w-full min-w-[760px] border-collapse text-center text-xs">
          <SignHeader ascendantSign={ascendantSign} />
          <tbody className="divide-y divide-border">
            {reduced.map((row) => (
              <tr key={row.planet}>
                <th className="px-2 py-1.5 text-left font-medium">{row.planet}<span className="block text-[10px] font-normal text-muted-foreground">BAV → Trikona → Ekadhipatya</span></th>
                {row.bindus.map((value, sign) => <td key={sign} className="px-1 py-1.5 tabular-nums"><span className="text-muted-foreground">{value}</span>·{row.trikona[sign]}·<strong>{row.ekadhipatya[sign]}</strong></td>)}
                <td className="px-2 py-1.5 font-semibold">{row.ekadhipatya.reduce((a, b) => a + b, 0)}</td>
              </tr>
            ))}
            <tr className="bg-muted/30 font-semibold"><th className="px-2 py-1.5 text-left">Reduced SAV</th>{reducedSav.map((value, sign) => <td key={sign}>{value}</td>)}<td>{reducedSav.reduce((a, b) => a + b, 0)}</td></tr>
          </tbody>
        </table>
        <table className="mt-4 w-full min-w-[420px] text-left text-xs">
          <thead className="text-[10px] uppercase text-muted-foreground"><tr><th className="py-1.5">Planet</th><th>Rashi pinda</th><th>Graha pinda</th><th>Shodhya pinda</th></tr></thead>
          <tbody className="divide-y divide-border">{reduced.map((row) => <tr key={row.planet}><th className="py-1.5">{row.planet}</th><td>{row.rashiPinda}</td><td>{row.grahaPinda}</td><td className="font-semibold">{row.shodhyaPinda}</td></tr>)}</tbody>
        </table>
      </Card>

      <Card title="Sarvashtakavarga · house analysis" note={`Total ${sav.total} (should be 337). 28+ bindus = strong house, below 25 = weak.`}>
        <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
          {sav.byHouse.map((value, index) => <div key={index} className={`rounded-lg p-2 text-center text-xs ${value >= 28 ? "bg-emerald-100 text-emerald-900" : value < 25 ? "bg-rose-100 text-rose-900" : "bg-muted"}`}><span className="block text-[10px]">H{index + 1}</span><strong className="text-sm">{value}</strong></div>)}
        </div>
        <ul className="mt-3 grid gap-1 text-xs sm:grid-cols-2">
          <li>Strong houses: <strong>{sav.strongHouses.join(", ") || "—"}</strong></li>
          <li>Weak houses: <strong>{sav.weakHouses.join(", ") || "—"}</strong></li>
          <li>11th &gt; 10th &gt; 12th (gains exceed effort, effort exceeds loss): <strong>{sav.gainsRule ? "Yes" : "No"}</strong></li>
          <li>Lagna ≥ 12th (income over expenses): <strong>{sav.lagnaStrong ? "Yes" : "No"}</strong></li>
          <li>Kendras (1, 4, 7, 10): <strong>{sav.kendra}</strong> · Trikonas (1, 5, 9): <strong>{sav.trikona}</strong></li>
          <li>Dusthanas (6, 8, 12): <strong>{sav.dusthana}</strong> · Upachayas (3, 6, 10, 11): <strong>{sav.upachaya}</strong></li>
        </ul>
        <p className="mt-2 text-[11px] text-muted-foreground">Kakshya lords: {KAKSHYA_LORDS.map(short).join(" → ")}.</p>
      </Card>
    </div>
  );
}
