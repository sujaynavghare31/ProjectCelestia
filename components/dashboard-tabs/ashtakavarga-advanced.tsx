"use client";

import { useEffect, useMemo, useState } from "react";
import type { EphemerisResponse } from "@/lib/kundali-types";
import { ALL_TARGET_NAMES, calculateAshtakavarga } from "@/lib/astrology/ashtakavarga";
import { advancedAshtakavarga, kakshyaOf, KAKSHYA_LORDS, prastara, savAnalysis, type AvPlanet } from "@/src/lib/ashtakavarga/advanced";
import AshtakavargaKundli from "./ashtakavarga-kundli";

const SHORT = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];
type Subtab = "bav" | "prastara" | "natal" | "shodhana";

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
        {SHORT.map((sign, index) => <th key={sign} className="px-1.5 py-2">{sign}<span className="block font-normal">H{((index - ascendantSign + 12) % 12) + 1}</span></th>)}
        <th className="px-2 py-2">Total</th>
      </tr>
    </thead>
  );
}

export default function AshtakavargaAdvanced({ data }: { data: EphemerisResponse }) {
  const [subtab, setSubtab] = useState<Subtab>(() => {
    try {
      const saved = window.localStorage.getItem("celestia-av-subtab");
      return saved === "bav" || saved === "prastara" || saved === "natal" || saved === "shodhana" ? saved : "bav";
    } catch { return "bav"; }
  });
  const [planet, setPlanet] = useState<AvPlanet>("Sun");
  const positions = useMemo(() => data.planets.map(({ name, sign }) => ({ name, sign })), [data.planets]);
  const ascendantSign = data.ascendant.sign;
  const bav = useMemo(() => calculateAshtakavarga(positions, { name: "Ascendant", sign: ascendantSign }), [positions, ascendantSign]);
  const reduced = useMemo(
    () => subtab === "shodhana" ? advancedAshtakavarga(bav.rows, positions) : [],
    [bav.rows, positions, subtab],
  );
  const sav = savAnalysis(bav.sarvashtakavarga, ascendantSign);

  useEffect(() => {
    try { window.localStorage.setItem("celestia-av-subtab", subtab); } catch { /* storage unavailable */ }
  }, [subtab]);

  const lagnaLongitude = data.ascendant.longitude;
  const lagnaDegree = ((lagnaLongitude % 30) + 30) % 30;
  const nearBoundary = lagnaDegree >= 29.833333 || lagnaDegree <= 0.166667;

  return (
    <div className="space-y-4">
      {nearBoundary && (
        <p role="alert" className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
          Lagna is near a sign boundary; a few seconds of birth-time error or a different ayanamsa changes the Lagna sign and every Lagna bindu.
        </p>
      )}

      <Card title="Sarvashtakavarga · house analysis" note={`Total ${sav.total}. Strong houses: ${sav.strongHouses.join(", ") || "—"} · Weak houses: ${sav.weakHouses.join(", ") || "—"}.`}>
        <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
          {sav.byHouse.map((value, index) => <div key={index} className={`rounded-lg p-2 text-center text-xs ${value >= 28 ? "bg-emerald-100 text-emerald-900" : value <= 24 ? "bg-amber-100 text-amber-900" : "bg-muted"}`}><span className="block text-[10px]">H{index + 1}</span><strong className="text-sm">{value}</strong></div>)}
        </div>
        <ul className="mt-3 grid gap-1 text-xs sm:grid-cols-2">
          <li>11th &gt; 10th &gt; 1st: <strong>{sav.gainsRule ? "Yes" : "No"}</strong></li>
          <li>1st ≥ 12th: <strong>{sav.lagnaStrong ? "Yes" : "No"}</strong></li>
          <li>Kendras: <strong>{sav.kendra}</strong> · Trikonas: <strong>{sav.trikona}</strong></li>
          <li>Dusthanas: <strong>{sav.dusthana}</strong> · Upachayas: <strong>{sav.upachaya}</strong></li>
        </ul>
      </Card>

      <div role="tablist" aria-label="Ashtakavarga detail views" className="flex flex-wrap gap-1 rounded-xl border border-border bg-card p-1">
        {([["bav","SAV & BAV"],["prastara","Prastara · Kakshya"],["natal","Natal Kakshya"],["shodhana","Shodhana · Pinda"]] as const).map(([key,label]) =>
          <button key={key} type="button" role="tab" aria-selected={subtab === key} onClick={() => setSubtab(key)} className={`rounded-lg px-3 py-2 text-xs ${subtab === key ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{label}</button>
        )}
      </div>

      {subtab === "bav" && (
        <Card title="BAV · Bhinnashtakavarga" note="Select a planet or Lagna. All includes the seven planet rows, SAV, and Lagna separately.">
          <div className="mb-3 flex flex-wrap gap-1">{ALL_TARGET_NAMES.map((name) => <button key={name} type="button" onClick={() => setPlanet(name === "Lagna" ? "Lagna" : name)} className={`rounded-md px-2.5 py-1 text-xs ${planet === name ? "bg-primary text-primary-foreground" : "border border-border"}`}>{name}</button>)}</div>
          <div className="grid gap-4 lg:grid-cols-[40%_60%]">
            <AshtakavargaKundli data={data} style="diamond" />
            <table className="w-full min-w-[720px] border-collapse text-center text-xs">
              <SignHeader ascendantSign={ascendantSign} />
              <tbody className="divide-y divide-border">
                {[...bav.rows, { planet: "Lagna", bindus: bav.lagnaRow.bindus, total: bav.lagnaRow.total }, { planet: "Sarvashtakavarga", bindus: bav.sarvashtakavarga, total: bav.sarvashtakavarga.reduce((a,b)=>a+b,0) }].map((row) => (
                  <tr key={row.planet}><th className="sticky left-0 bg-card px-2 py-2 text-left">{row.planet}</th>{row.bindus.map((value,index)=><td key={index} className="px-1.5 py-2">{value}</td>)}<td className="px-2 py-2 font-semibold">{row.total}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {subtab === "prastara" && (
        <Card title="Prastara Ashtakavarga · Kakshya" note="Rows follow Saturn, Jupiter, Mars, Sun, Venus, Mercury, Moon, Lagna.">
          <div className="mb-3 flex flex-wrap gap-1">{ALL_TARGET_NAMES.map((name) => <button key={name} type="button" onClick={() => setPlanet(name)} className={`rounded-md px-2.5 py-1 text-xs ${planet === name ? "bg-primary text-primary-foreground" : "border border-border"}`}>{name}</button>)}</div>
          {(() => {
            const table = prastara(planet, positions, ascendantSign);
            return <table className="w-full min-w-[720px] border-collapse text-center text-xs"><SignHeader ascendantSign={ascendantSign} /><tbody className="divide-y divide-border">{table.rows.map((row,index)=><tr key={row.contributor}><th className="px-2 py-2 text-left">{index+1}. {row.contributor}</th>{row.cells.map((cell,sign)=><td key={sign}>{cell ? "●" : "·"}</td>)}</tr>)}</tbody></table>;
          })()}
        </Card>
      )}

      {subtab === "natal" && (
        <Card title="Natal planets · Kakshya" note="Sun through Saturn and Lagna.">
          <table className="w-full min-w-[680px] text-xs">
            <thead className="text-muted-foreground"><tr><th className="py-2 text-left">Planet</th><th>Sign · degree</th><th>Kakshya</th><th>Lord</th><th>Bindu</th><th>BAV</th><th>SAV</th></tr></thead>
            <tbody className="divide-y divide-border">
              {[...data.planets.filter((p)=>ALL_TARGET_NAMES.includes(p.name as typeof ALL_TARGET_NAMES[number])), data.ascendant].map((body) => {
                const k = kakshyaOf(body.name === "Ascendant" ? lagnaLongitude : body.longitude);
                const pr = prastara(body.name === "Ascendant" ? "Lagna" : body.name as AvPlanet, positions, ascendantSign);
                const gives = pr.rows[k.index].cells[body.sign] === 1;
                const own = body.name === "Ascendant" ? bav.lagnaRow.bindus[body.sign] : bav.rows.find((row)=>row.planet===body.name)?.bindus[body.sign] ?? 0;
                return <tr key={body.name}><th className="py-2 text-left">{body.name === "Ascendant" ? "Lagna" : body.name}</th><td>{SHORT[body.sign]} {(((body.longitude % 30)+30)%30).toFixed(2)}°</td><td>{k.number}</td><td>{k.lord}</td><td className={gives ? "text-emerald-700" : "text-rose-700"}>{gives ? "Yes" : "No"}</td><td>{own}</td><td>{bav.sarvashtakavarga[body.sign]}</td></tr>;
              })}
            </tbody>
          </table>
        </Card>
      )}

      {subtab === "shodhana" && (
        <Card title="Shodhana · Shodhya Pinda" note="Trikona, then Ekadhipatya reduction. Lagna is shown for reference.">
          <table className="w-full min-w-[760px] border-collapse text-center text-xs">
            <SignHeader ascendantSign={ascendantSign} />
            <tbody className="divide-y divide-border">
              {[...reduced, { planet:"Lagna", bindus:bav.lagnaRow.bindus, trikona:[...bav.lagnaRow.bindus], ekadhipatya:[...bav.lagnaRow.bindus], rashiPinda:0, grahaPinda:0, shodhyaPinda:0 }].map((row) => (
                <tr key={row.planet}><th className="px-2 py-2 text-left">{row.planet}</th>{row.bindus.map((value,index)=><td key={index}>{value}·{row.trikona[index]}·<strong>{row.ekadhipatya[index]}</strong></td>)}</tr>
              ))}
            </tbody>
          </table>
          <table className="mt-4 w-full min-w-[420px] text-left text-xs"><thead><tr><th>Planet</th><th>Rashi pinda</th><th>Graha pinda</th><th>Shodhya pinda</th></tr></thead><tbody className="divide-y divide-border">{reduced.map((row)=><tr key={row.planet}><th className="py-2">{row.planet}</th><td>{row.rashiPinda}</td><td>{row.grahaPinda}</td><td className="font-semibold">{row.shodhyaPinda}</td></tr>)}</tbody></table>
          <details className="mt-3 rounded-lg border border-border p-3 text-xs"><summary className="cursor-pointer font-medium">Rules used</summary><p className="mt-2 text-muted-foreground">Trikona groups: (Ari, Leo, Sag), (Tau, Vir, Cap), (Gem, Lib, Aqu), (Can, Sco, Pis). Ekadhipatya pairs: Mars (Ari/Sco), Venus (Tau/Lib), Mercury (Gem/Vir), Jupiter (Sag/Pis), Saturn (Cap/Aqu). Rashi and Graha multipliers are applied by sign and graha as specified by BPHS.</p></details>
        </Card>
      )}
    </div>
  );
}
