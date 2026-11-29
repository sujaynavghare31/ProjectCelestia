import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import type { SavedProfile } from "@/lib/saved-profiles-cache";

// Saved charts for laptop (local) mode: one JSON file next to the app, no database.
const DATA_DIR = process.env.LOCAL_DATA_DIR || join(process.cwd(), ".local-data");
const FILE = join(DATA_DIR, "profiles.json");

let queue: Promise<unknown> = Promise.resolve();
function serialized<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

async function readAll(): Promise<SavedProfile[]> {
  try {
    const parsed = JSON.parse(await readFile(FILE, "utf8")) as unknown;
    return Array.isArray(parsed) ? (parsed as SavedProfile[]) : [];
  } catch {
    return [];
  }
}

async function writeAll(profiles: SavedProfile[]) {
  await mkdir(DATA_DIR, { recursive: true });
  const temp = `${FILE}.${process.pid}.tmp`;
  await writeFile(temp, `${JSON.stringify(profiles, null, 2)}\n`, "utf8");
  await rename(temp, FILE);
}

const byUpdated = (a: SavedProfile, b: SavedProfile) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");

export async function listLocalProfiles() {
  return (await readAll()).sort(byUpdated).slice(0, 500);
}

export type LocalProfileInput = Omit<SavedProfile, "id" | "updatedAt">;

export class LocalProfileConflictError extends Error {}

export function saveLocalProfile(input: LocalProfileInput, id?: string) {
  return serialized(async () => {
    const profiles = await readAll();
    if (input.chartName) {
      const clash = profiles.find((profile) => profile.chartName?.toLowerCase() === input.chartName?.toLowerCase() && profile.id !== id);
      if (clash) throw new LocalProfileConflictError("A chart with this name already exists. Choose a different chart name.");
    }
    const updatedAt = new Date().toISOString();
    if (id) {
      const index = profiles.findIndex((profile) => profile.id === id);
      if (index < 0) return null;
      profiles[index] = { ...profiles[index], ...input, id, updatedAt };
      await writeAll(profiles);
      return profiles[index];
    }
    const profile: SavedProfile = { ...input, id: randomUUID(), updatedAt };
    profiles.push(profile);
    await writeAll(profiles);
    return profile;
  });
}

export function updateLocalProfileNotes(id: string, notes: string) {
  return serialized(async () => {
    const profiles = await readAll();
    const index = profiles.findIndex((profile) => profile.id === id);
    if (index < 0) return null;
    profiles[index] = { ...profiles[index], notes, updatedAt: new Date().toISOString() };
    await writeAll(profiles);
    return profiles[index];
  });
}

export function deleteLocalProfile(id: string) {
  return serialized(async () => {
    const profiles = await readAll();
    const next = profiles.filter((profile) => profile.id !== id);
    if (next.length === profiles.length) return false;
    await writeAll(next);
    return true;
  });
}
