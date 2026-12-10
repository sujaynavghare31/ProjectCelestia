"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Wraps any chart: the ⤢ button shows the same content large in a dialog on the same page. */
export default function ExpandableBox({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <div className="group/box relative h-full w-full">
      {children}
      <button type="button" onClick={() => setOpen(true)} aria-label={`Expand ${title}`} title="Expand chart" className="absolute right-1 top-1 z-10 grid size-7 place-items-center rounded-md border border-border bg-card/90 text-sm text-muted-foreground opacity-70 shadow-sm hover:text-foreground hover:opacity-100 group-hover/box:opacity-100 print:hidden">⤢</button>
      {open && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#2A211E]/80 p-3 sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-label={title} className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[min(96vw,1000px)] flex-col rounded-2xl border border-border bg-card p-3 shadow-2xl sm:max-h-[calc(100dvh-3rem)]">
            <header className="mb-2 flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold">{title}</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="grid size-9 place-items-center rounded-lg border border-border text-lg hover:bg-muted">✕</button>
            </header>
            <div className="min-h-0 flex-1 overflow-auto"><div className="mx-auto aspect-square w-full max-w-[min(86vh,940px)]">{children}</div></div>
          </section>
        </div>,
        document.body,
      )}
    </div>
  );
}
