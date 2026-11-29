"use client";

import { Sun } from "lucide-react";

type Props = {
  label?: string;
  sublabel?: string;
  compact?: boolean;
  title?: string;
  description?: string;
  detail?: string;
  activity?: string;
  tone?: "calendar" | "dashboard";
};

export default function CelestiaLoader({
  label,
  sublabel,
  compact = false,
  title = "Loading",
  description = "",
  detail,
  activity = "Calculating positions",
  tone = "calendar",
}: Props) {
  const dashboardTone = tone === "dashboard";

  return (
    <div
      className={`flex ${compact ? "min-h-56" : "min-h-[340px]"} flex-col items-center justify-center rounded-2xl border ${compact ? "px-4 py-5" : "px-6"} text-center shadow-sm ${dashboardTone ? "border-border bg-card text-card-foreground" : "border-stone-200 bg-white/80 text-stone-900"}`}
      role="status"
      aria-live="polite"
    >
      <div className={`relative grid ${compact ? "size-20" : "size-24"} place-items-center rounded-full border shadow-inner ${dashboardTone ? "border-border bg-muted" : "border-stone-200 bg-[#FDFBF7]"}`}>
        <div className="absolute inset-2 animate-[spin_5s_linear_infinite] rounded-full border border-dashed border-[#C05A3A]/40 motion-reduce:animate-none" />
        <div className={`absolute inset-5 animate-[spin_3s_linear_infinite_reverse] rounded-full border motion-reduce:animate-none ${dashboardTone ? "border-border" : "border-stone-300"}`} />
        <span className="size-3 animate-pulse rounded-full bg-[#C05A3A] shadow-[0_0_16px_rgba(192,90,58,0.65)] motion-reduce:animate-none" />
      </div>
      <p className={`${compact ? "mt-4" : "mt-6"} font-serif text-xl tracking-wide`}>{label ?? title}</p>
      <p className={`mt-2 text-sm leading-6 ${dashboardTone ? "text-muted-foreground" : "text-stone-500"}`}>{sublabel ?? description}</p>
      <div className="mt-5 w-full max-w-sm">
        <div
          className={`relative h-2 rounded-full ${dashboardTone ? "bg-muted" : "bg-stone-100"}`}
          role="progressbar"
          aria-label="Estimated calculation progress"
          aria-valuetext="Calculation in progress"
        >
          <div className="h-full animate-[celestia-progress_5s_linear_forwards] rounded-full bg-[#C05A3A] motion-reduce:animate-none" style={{ width: "8%" }} />
          <span className="absolute top-1/2 size-4 animate-[celestia-progress-dot_5s_linear_forwards] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#C05A3A] shadow-[0_0_12px_rgba(192,90,58,0.6)] motion-reduce:animate-none" style={{ left: "8%" }} />
        </div>
        <div className={`mt-2 flex justify-between text-[10px] uppercase tracking-[0.14em] ${dashboardTone ? "text-muted-foreground" : "text-stone-400"}`}>
          <span>Estimated progress</span>
          <span>In progress</span>
        </div>
      </div>
      <div className={`mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[10px] uppercase tracking-[0.14em] ${dashboardTone ? "text-muted-foreground" : "text-stone-400"}`}>
        <Sun className="size-3 animate-pulse text-[#C05A3A] motion-reduce:animate-none" />
        <span>{activity}{detail ? ` · ${detail}` : ""}</span>
      </div>
    </div>
  );
}
