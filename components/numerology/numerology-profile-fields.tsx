"use client";

import { CalendarDays } from "lucide-react";
import { useKundaliStore } from "@/lib/kundali-store";

export default function NumerologyProfileFields() {
  const fullName = useKundaliStore((state) => state.profile.name);
  const dateOfBirth = useKundaliStore((state) => state.profile.date);
  const birthTime = useKundaliStore((state) => state.profile.time);
  const birthCity = useKundaliStore((state) => state.profile.city);
  const sex = useKundaliStore((state) => state.profile.sex);
  const setProfile = useKundaliStore((state) => state.setProfile);

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">Full name</span>
        <input value={fullName} onChange={(event) => setProfile({ name: event.target.value })} placeholder="Enter your full name" className="h-10 w-full rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/40" />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">Date of birth</span>
        <span className="relative block">
          <input type="date" value={dateOfBirth} onChange={(event) => setProfile({ date: event.target.value })} className="h-10 w-full rounded-lg border border-border bg-card px-3 pr-10 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40" />
          <CalendarDays className="pointer-events-none absolute right-3 top-3 size-4 text-slate-600" />
        </span>
      </label>
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">Birth time</span>
        <input type="time" step={1} value={birthTime} onChange={(event) => setProfile({ time: event.target.value })} className="h-10 w-full rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40" />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">Birth city</span>
        <input value={birthCity} onChange={(event) => setProfile({ city: event.target.value })} placeholder="Mumbai, India" className="h-10 w-full rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/40" />
      </label>
      <label className="block sm:col-span-2">
        <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">Gender</span>
        <span role="group" aria-label="Gender" className="inline-flex h-10 rounded-lg border border-border bg-muted/40 p-1">
          {(["male", "female"] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={sex === value}
              onClick={() => setProfile({ sex: value })}
              className={`rounded-md px-5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${sex === value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              {value === "male" ? "M" : "F"}
            </button>
          ))}
        </span>
      </label>
    </div>
  );
}
