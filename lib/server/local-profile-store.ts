import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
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
  const body = `${JSON.stringify(profiles, null, 2)}\n`;
  const temp = `${FILE}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(temp, body, "utf8");
  // Windows: rename over an existing file can fail (EPERM / EBUSY / EACCES) while antivirus,
  // OneDrive or the editor holds it. Retry briefly, then fall back to writing the file directly.
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      await rename(temp, FILE);
      return;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code ?? "";
      if (!["EPERM", "EBUSY", "EACCES", "EEXIST"].includes(code)) { await rm(temp, { force: true }); throw error; }
      await new Promise((resolve) => setTimeout(resolve, 60 * (attempt + 1)));
    }
  }
  await writeFile(FILE, body, "utf8");
  await rm(temp, { force: true });
}

const sameBirth = (a: Partial<SavedProfile>, b: Partial<SavedProfile>) =>
  a.dateOfBirth === b.dateOfBirth && (a.timeOfBirth ?? "").slice(0, 5) === (b.timeOfBirth ?? "").slice(0, 5)
  && Math.abs(Number(a.latitude) - Number(b.latitude)) < 1e-4 && Math.abs(Number(a.longitude) - Number(b.longitude)) < 1e-4;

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
      // Saving the same person again (same name and birth details) updates that chart instead of failing.
      if (clash && !id && sameBirth(clash, input)) id = clash.id;
      else if (clash) throw new LocalProfileConflictError(`A different chart is already saved as "${input.chartName}". Choose another name or save as a copy.`);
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
