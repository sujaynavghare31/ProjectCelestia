import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { metric } from "@vercel/functions";
import { ChartSex } from "../../../lib/generated/prisma/enums";
import { ClerkAccountConflictError, getCurrentDatabaseUser } from "@/lib/clerk-user";
import { prisma } from "@/lib/prisma";
import { isLocalMode } from "@/lib/clerk-config";
import { deleteLocalProfile, listLocalProfiles, LocalProfileConflictError, saveLocalProfile } from "@/lib/server/local-profile-store";

const LOCAL_USER_ID = "local-user";
const PROFILE_LIST_PAGE_SIZE = 50;
const profileSelect = {
  id: true,
  chartName: true,
  fullName: true,
  dateOfBirth: true,
  timeOfBirth: true,
  sex: true,
  latitude: true,
  longitude: true,
  timezone: true,
  city: true,
  notes: true,
  updatedAt: true,
} as const;

export const preferredRegion = ["bom1"];

type ProfileMethod = "GET" | "POST" | "DELETE";
type ProfileTimings = { auth: number; db: number; clerkProfile: number };
type ProfileHandler = (timings: ProfileTimings) => Promise<NextResponse>;

async function withProfileMetrics(method: ProfileMethod, handler: ProfileHandler) {
  const startedAt = performance.now();
  const timings: ProfileTimings = { auth: 0, db: 0, clerkProfile: 0 };
  let outcome: "success" | "rejected" | "error" = "success";
  let response: NextResponse;

  try {
    response = await handler(timings);
    if (!response.ok) outcome = response.status >= 500 ? "error" : "rejected";
  } catch (error) {
    outcome = "error";
    if (error instanceof ClerkAccountConflictError) {
      outcome = "rejected";
      response = NextResponse.json({ error: error.message }, { status: 409 });
    } else {
      console.error(`[profiles] ${method} request failed`, error);
      response = NextResponse.json(
        { error: "Saved charts are temporarily unavailable. Please try again." },
        { status: 500 },
      );
    }
  } finally {
    metric("profiles.request", 1, { method, outcome });
    metric("profiles.duration_ms", performance.now() - startedAt, { method });
  }

  if (method === "GET") {
    const duration = (value: number) => value.toFixed(2);
    response.headers.set(
      "Server-Timing",
      `auth;dur=${duration(timings.auth)}, db;dur=${duration(timings.db)}, clerk-profile;dur=${duration(timings.clerkProfile)}, total;dur=${duration(performance.now() - startedAt)}`,
    );
    response.headers.set("Cache-Control", "private, no-store");
  }
  return response;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isUniqueConstraintError(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

function serializeProfile(profile: {
  id: string;
  chartName: string | null;
  fullName: string;
  dateOfBirth: Date;
  timeOfBirth: string;
  sex: ChartSex;
  latitude: number;
  longitude: number;
  timezone: string;
  city: string | null;
  notes: string;
  updatedAt: Date;
}) {
  return {
    id: profile.id,
    chartName: profile.chartName,
    fullName: profile.fullName,
    dateOfBirth: profile.dateOfBirth.toISOString().slice(0, 10),
    timeOfBirth: profile.timeOfBirth,
    sex: profile.sex === ChartSex.MALE ? "male" : profile.sex === ChartSex.FEMALE ? "female" : "not-applicable",
    latitude: profile.latitude,
    longitude: profile.longitude,
    timezone: profile.timezone,
    city: profile.city,
    notes: profile.notes,
    updatedAt: profile.updatedAt.toISOString(),
  };
}

async function getProfiles(timings: ProfileTimings, request: Request) {
  const url = new URL(request.url);
  const requestedId = url.searchParams.get("id")?.trim() ?? "";
  const rawOffset = url.searchParams.get("offset") ?? "0";
  const offset = /^\d+$/.test(rawOffset) ? Number(rawOffset) : Number.NaN;
  if (requestedId.length > 100 || !Number.isSafeInteger(offset) || offset < 0 || offset > 100_000) {
    return NextResponse.json({ error: "Invalid saved chart query." }, { status: 400 });
  }
  if (isLocalMode) {
    const profiles = await listLocalProfiles();
    if (requestedId) {
      const profile = profiles.find(({ id }) => id === requestedId);
      return profile
        ? NextResponse.json({ userId: LOCAL_USER_ID, profile })
        : NextResponse.json({ error: "This saved chart could not be found." }, { status: 404 });
    }
    const page = profiles.slice(offset, offset + PROFILE_LIST_PAGE_SIZE + 1);
    const hasMore = page.length > PROFILE_LIST_PAGE_SIZE;
    const visibleProfiles = page.slice(0, PROFILE_LIST_PAGE_SIZE);
    return NextResponse.json({
      userId: LOCAL_USER_ID,
      profiles: visibleProfiles,
      hasMore,
      nextOffset: hasMore ? offset + visibleProfiles.length : null,
    });
  }
  const authStartedAt = performance.now();
  let clerkUserId: string | null | undefined;
  try {
    clerkUserId = (await auth()).userId;
  } finally {
    timings.auth = performance.now() - authStartedAt;
  }
  if (!clerkUserId) return NextResponse.json({ error: "Sign in to load saved charts." }, { status: 401 });

  const dbStartedAt = performance.now();
  try {
    if (requestedId) {
      const user = await getCurrentDatabaseUser(clerkUserId, (durationMs) => {
        timings.clerkProfile += durationMs;
      });
      if (!user) return NextResponse.json({ error: "Sign in to load saved charts." }, { status: 401 });
      const profile = await prisma.profile.findFirst({
        where: { id: requestedId, userId: user.id },
        select: profileSelect,
      });
      return profile
        ? NextResponse.json({ userId: clerkUserId, profile: serializeProfile(profile) })
        : NextResponse.json({ error: "This saved chart could not be found." }, { status: 404 });
    }
    const savedCharts = await prisma.user.findUnique({
      where: { clerkId: clerkUserId },
      select: {
        profiles: {
          orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
          skip: offset,
          take: PROFILE_LIST_PAGE_SIZE + 1,
          select: profileSelect,
        },
      },
    });
    let profiles = savedCharts?.profiles ?? [];

    if (!savedCharts) {
      const user = await getCurrentDatabaseUser(clerkUserId, (durationMs) => {
        timings.clerkProfile += durationMs;
      });
      if (!user) return NextResponse.json({ error: "Sign in to load saved charts." }, { status: 401 });

      profiles = await prisma.profile.findMany({
        where: { userId: user.id },
        orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
        skip: offset,
        take: PROFILE_LIST_PAGE_SIZE + 1,
        select: profileSelect,
      });
    }

    const hasMore = profiles.length > PROFILE_LIST_PAGE_SIZE;
    const visibleProfiles = profiles.slice(0, PROFILE_LIST_PAGE_SIZE);
    return NextResponse.json({
      userId: clerkUserId,
      profiles: visibleProfiles.map(serializeProfile),
      hasMore,
      nextOffset: hasMore ? offset + visibleProfiles.length : null,
    });
  } finally {
    timings.db = Math.max(0, performance.now() - dbStartedAt - timings.clerkProfile);
  }
}

export function GET(request: Request) {
  return withProfileMetrics("GET", (timings) => getProfiles(timings, request));
}

async function deleteProfile(request: Request) {
  if (isLocalMode) {
    const localId = new URL(request.url).searchParams.get("id")?.trim() ?? "";
    if (!localId || localId.length > 100) return NextResponse.json({ error: "This saved chart could not be found." }, { status: 400 });
    if (!(await deleteLocalProfile(localId))) return NextResponse.json({ error: "This saved chart could not be found." }, { status: 404 });
    return NextResponse.json({ id: localId });
  }
  const user = await getCurrentDatabaseUser();
  const userId = user?.id;
  if (!userId) return NextResponse.json({ error: "Sign in to remove saved charts." }, { status: 401 });

  const id = new URL(request.url).searchParams.get("id")?.trim() ?? "";
  if (!id || id.length > 100) return NextResponse.json({ error: "This saved chart could not be found." }, { status: 400 });

  const { count } = await prisma.profile.deleteMany({ where: { id, userId } });
  if (count !== 1) return NextResponse.json({ error: "This saved chart could not be found in your account." }, { status: 404 });

  return NextResponse.json({ id });
}

export function DELETE(request: Request) {
  return withProfileMetrics("DELETE", () => deleteProfile(request));
}

async function saveProfile(request: Request) {
  const user = isLocalMode ? null : await getCurrentDatabaseUser();
  const userId = isLocalMode ? LOCAL_USER_ID : user?.id;
  if (!userId) return NextResponse.json({ error: "Sign in to save this chart." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Enter valid chart details." }, { status: 400 });
  }
  if (!isRecord(body)) return NextResponse.json({ error: "Enter valid chart details." }, { status: 400 });

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const date = typeof body.date === "string" ? body.date : "";
  const time = typeof body.time === "string" ? body.time : "";
  const city = typeof body.city === "string" ? body.city.trim() : "";
  const timezone = typeof body.timezone === "string" ? body.timezone.trim() : "";
  const notes = typeof body.notes === "string" ? body.notes : "";
  const sex = body.sex;
  const latitude = body.lat;
  const longitude = body.lng;
  const id = typeof body.id === "string" ? body.id : "";
  const dateOfBirth = new Date(`${date}T00:00:00.000Z`);

  if (name.length > 100) return NextResponse.json({ error: "Chart name must be 100 characters or fewer." }, { status: 400 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(dateOfBirth.getTime()) || dateOfBirth.toISOString().slice(0, 10) !== date) {
    return NextResponse.json({ error: "Enter a valid birth date." }, { status: 400 });
  }
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(time)) {
    return NextResponse.json({ error: "Enter a valid birth time." }, { status: 400 });
  }
  if (!Number.isFinite(latitude) || Number(latitude) < -90 || Number(latitude) > 90) {
    return NextResponse.json({ error: "Latitude must be between -90 and 90." }, { status: 400 });
  }
  if (!Number.isFinite(longitude) || Number(longitude) < -180 || Number(longitude) > 180) {
    return NextResponse.json({ error: "Longitude must be between -180 and 180." }, { status: 400 });
  }
  if (city.length > 160 || !timezone || timezone.length > 100) {
    return NextResponse.json({ error: "Enter a valid city and timezone." }, { status: 400 });
  }
  if (notes.length > 10000) return NextResponse.json({ error: "Notes must be 10,000 characters or fewer." }, { status: 400 });
  if (sex !== "male" && sex !== "female" && sex !== "not-applicable") {
    return NextResponse.json({ error: "Choose a valid gender option." }, { status: 400 });
  }
  if (id.length > 100) return NextResponse.json({ error: "This saved chart could not be found." }, { status: 400 });

  const profileData = {
    chartName: name || null,
    fullName: name || city || "Untitled Jataka",
    dateOfBirth,
    timeOfBirth: time,
    sex: sex === "male" ? ChartSex.MALE : sex === "female" ? ChartSex.FEMALE : ChartSex.NOT_APPLICABLE,
    latitude: Number(latitude),
    longitude: Number(longitude),
    timezone,
    city: city || null,
    notes,
  };

  if (isLocalMode) {
    try {
      const saved = await saveLocalProfile({
        chartName: profileData.chartName,
        fullName: profileData.fullName,
        dateOfBirth: date,
        timeOfBirth: time,
        sex,
        latitude: profileData.latitude,
        longitude: profileData.longitude,
        timezone,
        city: profileData.city,
        notes,
      }, id || undefined);
      if (!saved) return NextResponse.json({ error: "This saved chart could not be found." }, { status: 404 });
      return NextResponse.json({ profile: saved }, { status: id ? 200 : 201 });
    } catch (error) {
      if (error instanceof LocalProfileConflictError) return NextResponse.json({ error: error.message }, { status: 409 });
      throw error;
    }
  }

  try {
    if (id) {
      const { count } = await prisma.profile.updateMany({
        where: { id, userId },
        data: profileData,
      });
      if (count !== 1) {
        return NextResponse.json({ error: "This saved chart could not be found in your account." }, { status: 404 });
      }
    } else {
      const created = await prisma.profile.create({
        data: { ...profileData, userId },
        select: profileSelect,
      });
      return NextResponse.json({ profile: serializeProfile(created) }, { status: 201 });
    }
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return NextResponse.json({ error: "A chart with this name already exists. Choose a different chart name." }, { status: 409 });
    }
    throw error;
  }

  const saved = await prisma.profile.findFirst({ where: { id, userId }, select: profileSelect });
  if (!saved) return NextResponse.json({ error: "Chart save could not be confirmed." }, { status: 500 });

  return NextResponse.json({ profile: serializeProfile(saved) }, { status: id ? 200 : 201 });
}

export function POST(request: Request) {
  return withProfileMetrics("POST", () => saveProfile(request));
}
