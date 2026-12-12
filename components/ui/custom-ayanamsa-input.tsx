"use client";

import { useEffect, useRef, useState } from "react";
import { normalizeCustomAyanamsaDegrees } from "@/lib/ayanamsa-utils";

const INPUT_TITLE = "Enter custom Ayanamsa in degrees (e.g. 24.24)";

function formatDegrees(value: number) {
  return String(Number(value.toFixed(4)));
}

export function CustomAyanamsaInput({
  value,
  onCommit,
  className = "",
}: {
  value: number;
  onCommit: (degrees: number) => void;
  className?: string;
}) {
  const [draft, setDraft] = useState(() => formatDegrees(value));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const committedValue = useRef(value);

  useEffect(() => {
    committedValue.current = value;
    setDraft(formatDegrees(value));
  }, [value]);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const commit = (raw = draft) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (!raw.trim()) {
      setDraft(formatDegrees(value));
      return;
    }
    const normalized = normalizeCustomAyanamsaDegrees(Number(raw));
    if (normalized === null) {
      setDraft(formatDegrees(value));
      return;
    }
    setDraft(formatDegrees(normalized));
    if (normalized === committedValue.current) return;
    committedValue.current = normalized;
    onCommit(normalized);
  };

  return (
    <input
      type="number"
      inputMode="decimal"
      min={-360}
      max={360}
      step="0.0001"
      value={draft}
      aria-label="Custom Ayanamsa in degrees"
      title={INPUT_TITLE}
      onPointerDown={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
      onChange={(event) => {
        const next = event.target.value;
        setDraft(next);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => commit(next), 350);
      }}
      onBlur={() => commit()}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          commit();
          event.currentTarget.blur();
        } else if (event.key === "Escape") {
          if (timer.current) clearTimeout(timer.current);
          timer.current = null;
          setDraft(formatDegrees(value));
          event.currentTarget.blur();
        }
      }}
      className={`h-6 w-[76px] rounded-sm border-0 bg-transparent px-1 text-right font-mono text-[10px] tabular-nums text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${className}`}
    />
  );
}
