import { NextResponse } from "next/server";
import { z } from "zod";
import { findMuhurats } from "@/lib/astrology/muhurat/engine";

export const runtime = "nodejs";

const schema = z.object({
  activity: z.string().min(1).max(40),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  days: z.number().int().min(1).max(45),
  lat: z.number().min(-66).max(66),
  lng: z.number().min(-180).max(180),
  timezone: z.string().min(1).max(64),
  system: z.enum(["vedic", "western"]).default("vedic"),
  gemPlanet: z.string().max(12).optional(),
  direction: z.enum(["east", "west", "north", "south"]).optional(),
  natalMoonLongitude: z.number().min(0).max(360).optional(),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid muhurat request." }, { status: 400 });
  try {
    return NextResponse.json(findMuhurats(parsed.data));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Muhurat search failed." }, { status: 500 });
  }
}
