import { mkdir, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

// Swiss Ephemeris data files for asteroids / centaurs / dwarf planets (used by /api/points).
// Files live under /ftp/swisseph/ephe/ on astro.com; the main files are also mirrored on GitHub.
const SOURCES = [
  "https://www.astro.com/ftp/swisseph/ephe/",
  "https://raw.githubusercontent.com/aloistr/swisseph/master/ephe/",
];
const FILES = [
  "seas_18.se1", "semo_18.se1",
  "ast7/se07066s.se1", "ast1/se01181s.se1",
  "ast0/se00433s.se1", "ast0/se00016s.se1", "ast0/se00010s.se1", "ast0/se00005s.se1", "ast0/se00019s.se1",
  "ast136/s136199s.se1", "ast90/s090377s.se1", "ast136/s136472s.se1", "ast136/s136108s.se1", "ast50/s050000s.se1", "ast90/s090482s.se1",
];

async function main() {
  await mkdir("ephe", { recursive: true });
  const manifest: Array<{ file: string; bytes: number; source: string }> = [];
  const missing: string[] = [];
  for (const file of FILES) {
    let saved = false;
    for (const root of SOURCES) {
      try {
        const response = await fetch(`${root}${file}`);
        if (!response.ok) continue;
        const data = Buffer.from(await response.arrayBuffer());
        if (data.length < 1024) continue;
        const target = join("ephe", file);
        await mkdir(dirname(target), { recursive: true });
        await writeFile(target, data);
        manifest.push({ file, bytes: (await stat(target)).size, source: root });
        saved = true;
        break;
      } catch {
        /* try the next source */
      }
    }
    if (!saved) missing.push(file);
  }
  await writeFile("ephe/manifest.json", `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`Downloaded ${manifest.length}/${FILES.length} ephemeris files.${missing.length ? ` Missing: ${missing.join(", ")}` : ""}`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
