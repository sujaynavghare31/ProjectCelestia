"use client";

import { useState } from "react";
import { formatInTimeZone } from "date-fns-tz";
import type { TreePeriod } from "@/src/lib/returns/dashaTree";

const LEVELS = ["Dasha", "Antar", "Pratyantar", "Sookshma", "Prana"];

/** Expandable dasha table: click a row to open its Antar → Pratyantar → Sookshma → Prana periods. */
export default function DashaTreeTable({ title, note, rows, tz, childrenOf, labelOf = (lord) => lord, maxDepth = 4 }: {
  title: string;
  note?: string;
  rows: TreePeriod[];
  tz: string;
  childrenOf: (period: TreePeriod, depth: number) => TreePeriod[];
  labelOf?: (lord: string) => string;
  maxDepth?: number;
}) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const now = Date.now();
  const days = (p: TreePeriod) => (p.end.getTime() - p.start.getTime()) / 86400000;
  const fmt = (d: Date, depth: number) => formatInTimeZone(d, tz, depth >= 2 ? "dd MMM yy HH:mm" : "dd MMM yyyy");
  const render = (periods: TreePeriod[], depth: number, path: string): React.ReactNode[] => periods.flatMap((p, i) => {
    const id = `${path}/${i}`;
    const current = p.start.getTime() <= now && now < p.end.getTime();
    const canOpen = depth < maxDepth - 1 && days(p) > 0.0005;
    const row = (
      <tr key={id} className={`border-t border-border ${current ? "bg-[#FBE9E1] font-semibold" : ""}`}>
        <td className="py-1" style={{ paddingLeft: depth * 14 }}>
          {canOpen ? <button type="button" onClick={() => setOpen((o) => ({ ...o, [id]: !o[id] }))} className="mr-1 w-4 text-muted-foreground" aria-label={open[id] ? "Collapse" : "Expand"}>{open[id] ? "▾" : "▸"}</button> : <span className="mr-1 inline-block w-4" />}
          {labelOf(p.lord)} <span className="text-[10px] font-normal text-muted-foreground">{LEVELS[depth]}</span>
        </td>
        <td>{fmt(p.start, depth)}</td>
        <td>{fmt(p.end, depth)}</td>
        <td>{days(p) >= 1 ? days(p).toFixed(1) : `${(days(p) * 24).toFixed(1)} h`}</td>
      </tr>
    );
    return open[id] ? [row, ...render(childrenOf(p, depth + 1), depth + 1, id)] : [row];
  });
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card p-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      {note && <p className="text-[11px] text-muted-foreground">{note}</p>}
      <p className="text-[11px] text-muted-foreground">Click ▸ to open Antar → Pratyantar → Sookshma periods.</p>
      <table className="mt-2 w-full min-w-[420px] text-left text-xs"><thead className="text-muted-foreground"><tr><th className="py-1">Lord</th><th>From</th><th>To</th><th>Days</th></tr></thead>
        <tbody>{render(rows, 0, "r")}</tbody></table>
    </div>
  );
}
