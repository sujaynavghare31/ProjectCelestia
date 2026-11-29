import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const dir = mkdtempSync(join(tmpdir(), "celestia-local-"));

describe("local profile store (laptop mode)", () => {
  beforeAll(() => { vi.stubEnv("LOCAL_DATA_DIR", dir); });
  afterAll(() => { vi.unstubAllEnvs(); rmSync(dir, { recursive: true, force: true }); });

  it("saves, lists, renames-conflicts, edits notes and deletes", async () => {
    const store = await import("./local-profile-store");
    const base = { chartName: "Test", fullName: "Test", dateOfBirth: "1985-09-06", timeOfBirth: "06:55:00", sex: "male" as const, latitude: 28.6, longitude: 77.2, timezone: "Asia/Kolkata", city: "Delhi", notes: "" };
    const saved = await store.saveLocalProfile(base);
    expect(saved?.id).toBeTruthy();
    expect((await store.listLocalProfiles()).map((profile) => profile.chartName)).toEqual(["Test"]);
    // Same name and same birth details → updates the saved chart instead of failing.
    expect((await store.saveLocalProfile({ ...base, notes: "again" }))?.id).toBe(saved!.id);
    expect(await store.listLocalProfiles()).toHaveLength(1);
    // Same name but a different person → conflict.
    await expect(store.saveLocalProfile({ ...base, dateOfBirth: "1990-01-01" })).rejects.toThrow(/already saved/);
    expect((await store.updateLocalProfileNotes(saved!.id, "hello"))?.notes).toBe("hello");
    expect(await store.deleteLocalProfile(saved!.id)).toBe(true);
    expect(await store.listLocalProfiles()).toEqual([]);
  });
});
