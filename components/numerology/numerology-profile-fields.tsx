"use client";

import { CalendarDays } from "lucide-react";
import { useKundaliStore } from "@/lib/kundali-store";

export default function NumerologyProfileFields() {
  const fullName = useKundaliStore((state) => state.profile.name);
  const dateOfBirth = useKundaliStore((state) => state.profile.date);
  const setProfile = useKundaliStore((state) => state.setProfile);

  return (
    <div className="space-y-3.5">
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
    </div>
  );
}
