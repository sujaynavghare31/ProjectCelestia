import { describe, expect, it } from "vitest";
import {
  hasBirthProfileChartChanges,
  mergeExternalBirthProfile,
  normalizeBirthProfileForCalculation,
} from "./birth-profile-draft";
import type { BirthProfile } from "@/lib/kundali-store";

const profile: BirthProfile = {
  id: "profile-1",
  name: "Birth chart",
  sex: "male",
  date: "1990-01-02",
  time: "03:04:05",
  lat: 19.076,
  lng: 72.8777,
  timezone: "Asia/Kolkata",
  city: "Mumbai",
  notes: "Original notes",
};

describe("birth profile draft helpers", () => {
  it("normalizes the submitted name without mutating the local draft", () => {
    const draft = { ...profile, name: "  ", notes: "Unsaved note" };

    expect(normalizeBirthProfileForCalculation(draft)).toMatchObject({
      ...draft,
      name: "Birth chart",
    });
    expect(draft.name).toBe("  ");
    expect(draft.notes).toBe("Unsaved note");
  });

  it("marks chart inputs dirty while ignoring notes, timezone, and id", () => {
    expect(hasBirthProfileChartChanges({
      ...profile,
      id: "different-id",
      timezone: "Asia/Tokyo",
      notes: "Edited notes",
    }, profile, false)).toBe(false);

    expect(hasBirthProfileChartChanges({ ...profile, time: "03:05:05" }, profile, false)).toBe(true);
    expect(hasBirthProfileChartChanges(profile, profile, true)).toBe(true);
  });

  it("merges external profile edits without replacing locally edited fields", () => {
    const incoming = { ...profile, name: "Updated name", date: "1991-02-03", city: "Pune" };
    const draft = { ...profile, name: "Local name", time: "04:05:06" };

    expect(mergeExternalBirthProfile(profile, incoming, draft)).toEqual({
      ...draft,
      date: incoming.date,
      city: incoming.city,
    });
  });
});
