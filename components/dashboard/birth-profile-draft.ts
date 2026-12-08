import type { BirthProfile } from "@/lib/kundali-store";

export function normalizeBirthProfileForCalculation(draft: BirthProfile): BirthProfile {
  return { ...draft, name: draft.name.trim() || "Birth chart" };
}

export function mergeExternalBirthProfile(
  previous: BirthProfile,
  incoming: BirthProfile,
  draft: BirthProfile,
): BirthProfile {
  const updates: Partial<BirthProfile> = {};
  for (const key of Object.keys(incoming) as (keyof BirthProfile)[]) {
    if (previous[key] !== incoming[key] && draft[key] === previous[key]) {
      Object.assign(updates, { [key]: incoming[key] });
    }
  }
  return Object.keys(updates).length === 0 ? draft : { ...draft, ...updates };
}

export function hasBirthProfileChartChanges(
  draft: BirthProfile,
  submitted: BirthProfile | null,
  placeSelectionInvalid: boolean,
) {
  if (!submitted) return false;
  const normalizeName = (name: string) => name === "Current transit" ? "" : name.trim() || "Birth chart";
  return normalizeName(draft.name) !== normalizeName(submitted.name)
    || draft.sex !== submitted.sex
    || draft.date !== submitted.date
    || draft.time !== submitted.time
    || placeSelectionInvalid
    || draft.city !== submitted.city
    || draft.lat !== submitted.lat
    || draft.lng !== submitted.lng;
}
