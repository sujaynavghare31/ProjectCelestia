"use client";

import { memo, useCallback, useEffect, useState } from "react";
import { FileText, X } from "lucide-react";

const CONTROL_CLASS = "h-10 box-border rounded-xl border border-input bg-card px-2.5 text-xs text-card-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40";

function KundaliDashboardProfileFieldsComponent({
  profileName,
  onCommitName,
}: {
  profileName: string;
  onCommitName: (name: string) => void;
}) {
  const [nameDraft, setNameDraft] = useState(profileName === "Current transit" ? "" : profileName);

  useEffect(() => {
    setNameDraft(profileName === "Current transit" ? "" : profileName);
  }, [profileName]);

  const commitName = () => {
    const currentName = profileName === "Current transit" ? "" : profileName;
    if (nameDraft !== currentName) onCommitName(nameDraft);
  };

  return (
    <label className="flex min-w-0 flex-col text-xs font-medium text-slate-700 dark:text-slate-300">
      Chart name
      <input
        aria-label="Chart name"
        type="text"
        maxLength={100}
        value={nameDraft}
        onChange={(event) => setNameDraft(event.target.value)}
        onBlur={commitName}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.blur();
          }
        }}
        placeholder="Enter Jataka's name"
        className={`${CONTROL_CLASS} mt-1 w-full text-base placeholder:text-slate-600 dark:placeholder:text-slate-400 md:text-sm`}
      />
    </label>
  );
}

const KundaliDashboardProfileFields = memo(KundaliDashboardProfileFieldsComponent);
export default KundaliDashboardProfileFields;

export function ChartNotesButton({
  profileNotes,
  onCommitNotes,
}: {
  profileNotes: string;
  onCommitNotes: (notes: string) => void;
}) {
  const [notesDraft, setNotesDraft] = useState(profileNotes);
  const [notesExpanded, setNotesExpanded] = useState(false);

  useEffect(() => {
    setNotesDraft(profileNotes);
  }, [profileNotes]);

  const commitNotes = useCallback(() => {
    if (notesDraft !== profileNotes) onCommitNotes(notesDraft);
  }, [notesDraft, onCommitNotes, profileNotes]);
  const closeNotes = useCallback(() => {
    commitNotes();
    setNotesExpanded(false);
  }, [commitNotes]);
  const notesPreview = profileNotes.trim();
  const title = notesPreview
    ? `Chart notes: ${notesPreview.slice(0, 160)}${notesPreview.length > 160 ? "…" : ""}`
    : "Add notes for this chart";

  useEffect(() => {
    if (!notesExpanded) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeNotes();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [closeNotes, notesExpanded]);

  return (
    <>
      <button
        type="button"
        onClick={() => setNotesExpanded(true)}
        title={title}
        aria-label="Chart notes"
        aria-expanded={notesExpanded}
        aria-controls={notesExpanded ? "chart-notes-editor" : undefined}
        className="inline-flex h-10 w-full min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-stone-200 bg-card px-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/40 dark:border-stone-700"
      >
        <FileText aria-hidden="true" className="size-3.5" />
        Notes
        {notesPreview && <span aria-hidden="true" className="size-1.5 rounded-full bg-[#C05A3A]" />}
      </button>
      {notesExpanded && (
        <div
          className="fixed inset-0 z-[110] grid place-items-center bg-slate-950/45 p-3 sm:p-6"
          onPointerDown={(event) => {
            if (event.target === event.currentTarget) closeNotes();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="chart-notes-heading"
            className="max-h-[min(88dvh,42rem)] w-full max-w-xl overflow-y-auto rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-2xl sm:p-5"
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 id="chart-notes-heading" className="text-sm font-semibold">Chart notes</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">Add context, events, or observations for this chart.</p>
              </div>
              <button type="button" onClick={closeNotes} aria-label="Close chart notes" className="grid size-10 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/40">
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>
            <textarea
              id="chart-notes-editor"
              autoFocus
              maxLength={10000}
              rows={8}
              value={notesDraft}
              onChange={(event) => setNotesDraft(event.target.value)}
              onBlur={commitNotes}
              placeholder="Add chart notes..."
              className="min-h-48 w-full resize-y rounded-lg border border-input bg-background px-3 py-2.5 text-sm leading-6 text-foreground outline-none placeholder:text-muted-foreground focus:border-[#C05A3A] focus:ring-2 focus:ring-[#C05A3A]/40"
            />
            <p aria-live="polite" className="mt-1 text-right text-[11px] tabular-nums text-muted-foreground">{notesDraft.length.toLocaleString()}/10,000</p>
          </section>
        </div>
      )}
    </>
  );
}
