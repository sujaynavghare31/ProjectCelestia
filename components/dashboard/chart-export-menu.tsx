"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Download, LoaderCircle } from "lucide-react";

type ExportFormat = "pdf" | "png";

export default function ChartExportMenu({
  busy,
  disabled,
  onExport,
}: {
  busy: ExportFormat | null;
  disabled: boolean;
  onExport: (format: ExportFormat) => void;
}) {
  const [open, setOpen] = useState(false);
  const [mobileMenuTop, setMobileMenuTop] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
        setMobileMenuTop(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        setMobileMenuTop(null);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const exportOptions: Array<{ format: ExportFormat; title: string; description: string }> = [
    {
      format: "pdf",
      title: "Download Full Report (PDF)",
      description: "Active charts, Planetary Positions & Vimshottari Dasha",
    },
    {
      format: "png",
      title: "Download Screen Image (PNG)",
      description: "Side-by-side active charts & snapshot",
    },
  ];

  return (
    <div ref={containerRef} className="relative border-l border-stone-200 pl-2">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-busy={Boolean(busy)}
        disabled={disabled}
        onClick={() => {
          if (open) {
            setOpen(false);
            setMobileMenuTop(null);
            return;
          }
          const triggerBounds = triggerRef.current?.getBoundingClientRect();
          setMobileMenuTop(
            window.innerWidth < 640 && triggerBounds
              ? Math.max(16, Math.min(triggerBounds.bottom + 8, window.innerHeight - 152))
              : null,
          );
          setOpen(true);
        }}
        className="inline-flex h-11 min-h-11 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C05A3A]/35 bg-[#FDF2EC] px-3 text-xs font-semibold text-[#9F452C] transition-colors hover:bg-[#FBE6DA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/40 disabled:cursor-not-allowed disabled:opacity-50 sm:h-8 sm:min-h-0"
      >
        {busy ? <LoaderCircle aria-hidden="true" className="size-3.5 animate-spin" /> : <Download aria-hidden="true" className="size-3.5" />}
        {busy ? `Preparing ${busy.toUpperCase()}…` : "Export"}
        <ChevronDown aria-hidden="true" className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div
          role="menu"
          aria-label="Export active chart screen"
          style={mobileMenuTop === null ? undefined : { position: "fixed", top: mobileMenuTop, left: 16, right: 16 }}
          className="absolute right-0 top-full z-[80] mt-2 max-h-[calc(100dvh-2rem)] w-[min(22rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-stone-200 bg-white p-1.5 shadow-[0_12px_28px_rgba(28,25,23,0.16)]"
        >
          {exportOptions.map(({ format, title, description }) => (
            <button
              key={format}
              type="button"
              role="menuitem"
              disabled={Boolean(busy)}
              onClick={() => {
                setOpen(false);
                setMobileMenuTop(null);
                onExport(format);
              }}
              className="flex min-h-14 w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/40 disabled:cursor-wait disabled:opacity-60"
            >
              {busy === format
                ? <LoaderCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 animate-spin text-[#A9472A]" />
                : <Download aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[#A9472A]" />}
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-stone-900">{title}</span>
                <span className="mt-0.5 block text-[11px] leading-4 text-stone-600">{description}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
