import { NextResponse } from "next/server";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { isLocalMode } from "@/lib/clerk-config";

export const runtime = "nodejs";

// Your Chandra Kala Nadi notes, kept next to the app in laptop (local) mode. Online the browser keeps them.
const FILE = join(process.env.LOCAL_DATA_DIR || join(process.cwd(), ".local-data"), "nadi-readings.json");

export async function GET() {
  if (!isLocalMode) return NextResponse.json({ notes: null });
  try { return NextResponse.json({ notes: JSON.parse(await readFile(FILE, "utf8")) }); } catch { return NextResponse.json({ notes: {} }); }
}

export async function PUT(request: Request) {
  if (!isLocalMode) return NextResponse.json({ error: "Stored in this browser only." }, { status: 404 });
  const body = await request.json().catch(() => null) as { notes?: Record<string, { note?: string; summary?: string }> } | null;
  if (!body?.notes || typeof body.notes !== "object") return NextResponse.json({ error: "Invalid notes." }, { status: 400 });
  const clean = Object.fromEntries(Object.entries(body.notes).slice(0, 2000).filter(([k]) => /^[A-Za-z]+\|\d{1,3}$/.test(k))
    .map(([k, v]) => [k, { note: String(v?.note ?? "").slice(0, 4000) || undefined, summary: String(v?.summary ?? "").slice(0, 4000) || undefined }]));
  await mkdir(join(FILE, ".."), { recursive: true });
  await writeFile(FILE, JSON.stringify(clean, null, 2), "utf8");
  return NextResponse.json({ saved: Object.keys(clean).length });
}
