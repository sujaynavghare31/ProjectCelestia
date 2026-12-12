"use client";

import type { ReactNode } from "react";
import { Maximize2 } from "lucide-react";

export default function ChartCanvas({
  children,
  onExpand,
}: {
  children: ReactNode;
  onExpand: () => void;
}) {
  return (
    <div data-chart-canvas="true" className="relative mx-auto aspect-square w-full max-w-[540px]">
      <div data-chart-plot="true" className="absolute left-2.5 right-11 top-11 bottom-2.5">
        {children}
      </div>
      <button
        type="button"
        onClick={onExpand}
        aria-label="Expand chart"
        title="Expand chart"
        data-chart-expand-button="true"
        className="absolute top-2.5 right-2.5 z-10 grid h-8 w-8 place-items-center rounded-lg border border-border bg-background/85 text-muted-foreground backdrop-blur-xs transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 print:hidden"
      >
        <Maximize2 aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}
