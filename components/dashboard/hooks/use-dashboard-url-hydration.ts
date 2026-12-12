"use client";

import { useEffect, type Dispatch, type MutableRefObject, type SetStateAction, type TransitionStartFunction } from "react";
import { dashboardTabFromLocation, retainRecentTabs, type DashboardTab } from "@/components/dashboard/dashboard-tabs-config";
import { decodeSharePayload } from "@/lib/charts/share-link";
import { getBirthDateTimeError } from "@/lib/astrology/ephemeris-input";
import { PROFILE_DRAFT_STORAGE_KEY } from "@/lib/astrology/profile-draft";
import { useKundaliStore, type BirthProfile } from "@/lib/kundali-store";
import type { ChartStyle, CuspSystem } from "@/lib/kundali-types";
import {
  consumeSelectedSavedProfileHandoff,
  fetchSavedProfile,
  getCachedSavedProfiles,
  clearCachedSavedProfiles,
  type SavedProfile,
} from "@/lib/saved-profiles-cache";

function isCuspSystem(value: string | null): value is CuspSystem {
  return value === "equal" || value === "placidus" || value === "carter" || value === "kp";
}

function parseProfileDraft(value: string): BirthProfile | null {
  let draft: unknown;
  try { draft = JSON.parse(value); } catch { return null; }
  if (typeof draft !== "object" || draft === null) return null;
  const record = draft as Record<string, unknown>;
  const sex = record.sex === "female" ? "female" : "male";
  if (
    typeof record.name !== "string"
    || typeof record.date !== "string"
    || typeof record.time !== "string"
    || typeof record.lat !== "number"
    || typeof record.lng !== "number"
    || typeof record.timezone !== "string"
    || typeof record.city !== "string"
    || typeof record.notes !== "string"
    || getBirthDateTimeError(record.date, record.time)
  ) return null;
  return {
    id: typeof record.id === "string" ? record.id : "",
    name: record.name,
    sex,
    date: record.date,
    time: record.time,
    lat: record.lat,
    lng: record.lng,
    timezone: record.timezone,
    city: record.city,
    notes: record.notes,
  };
}

export function useDashboardUrlHydration({
  clerkUserId,
  setProfile,
  setProfileSyncRevision,
  setSubmittedProfile,
  setDashboardTab,
  setSelectedDashboardTab,
  setVisitedTabs,
  startTabTransition,
  setChartStyle,
  setCuspSystem,
  setReferenceName,
  setAuxiliaryType,
  setAuxiliaryChartId,
  setBtrOffsetSeconds,
  setSavedProfileId,
  setChartMode,
  setProfileActionError,
  setProfileActionMessage,
  setSharedChartName,
  setSharedChartDismissed,
  immediateChartRequest,
  initialProfileSubmitted,
  sharedChartHandled,
  openedSavedProfileId,
  loadCuspCalculator,
  previousSavedProfilesUserId,
}: {
  clerkUserId: string | null | undefined;
  setProfile: (profile: Partial<BirthProfile>) => void;
  setProfileSyncRevision: Dispatch<SetStateAction<number>>;
  setSubmittedProfile: Dispatch<SetStateAction<BirthProfile | null>>;
  setDashboardTab: Dispatch<SetStateAction<DashboardTab>>;
  setSelectedDashboardTab: Dispatch<SetStateAction<DashboardTab>>;
  setVisitedTabs: Dispatch<SetStateAction<Set<DashboardTab>>>;
  startTabTransition: TransitionStartFunction;
  setChartStyle: (style: ChartStyle) => void;
  setCuspSystem: Dispatch<SetStateAction<CuspSystem>>;
  setReferenceName: Dispatch<SetStateAction<string>>;
  setAuxiliaryType: Dispatch<SetStateAction<"divisional" | "transit" | "solar" | "tajika" | "progressions">>;
  setAuxiliaryChartId: Dispatch<SetStateAction<string>>;
  setBtrOffsetSeconds: Dispatch<SetStateAction<number>>;
  setSavedProfileId: Dispatch<SetStateAction<string | null>>;
  setChartMode: Dispatch<SetStateAction<"transit" | "birth">>;
  setProfileActionError: Dispatch<SetStateAction<string | null>>;
  setProfileActionMessage: Dispatch<SetStateAction<string | null>>;
  setSharedChartName: Dispatch<SetStateAction<string | null>>;
  setSharedChartDismissed: Dispatch<SetStateAction<boolean>>;
  immediateChartRequest: MutableRefObject<boolean>;
  initialProfileSubmitted: MutableRefObject<boolean>;
  sharedChartHandled: MutableRefObject<boolean>;
  openedSavedProfileId: MutableRefObject<string | null>;
  loadCuspCalculator: () => Promise<void>;
  previousSavedProfilesUserId: MutableRefObject<string | null>;
}) {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("chart") !== "bhava") return;
    setChartStyle("bhava");
    const requestedSystem = params.get("cusps");
    if (isCuspSystem(requestedSystem)) setCuspSystem(requestedSystem);
    setReferenceName("Ascendant");
    void loadCuspCalculator();
  }, [loadCuspCalculator, setChartStyle, setCuspSystem, setReferenceName]);

  useEffect(() => {
    const syncTab = () => {
      const { tab: nextTab, replacementSearch } = dashboardTabFromLocation(window.location.pathname, window.location.search);
      if (nextTab !== "strength") {
        const params = new URLSearchParams(window.location.search);
        if (params.has("vim")) {
          params.delete("vim");
          window.history.replaceState(window.history.state, "", `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ""}${window.location.hash}`);
        }
      }
      if (replacementSearch !== null) {
        window.history.replaceState(window.history.state, "", `${window.location.pathname}${replacementSearch}${window.location.hash}`);
      }
      setSelectedDashboardTab(nextTab);
      setVisitedTabs((visited) => retainRecentTabs(visited, nextTab));
      startTabTransition(() => setDashboardTab(nextTab));
    };
    syncTab();
    window.addEventListener("popstate", syncTab);
    return () => window.removeEventListener("popstate", syncTab);
  }, [setDashboardTab, setSelectedDashboardTab, setVisitedTabs, startTabTransition]);

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("s");
    if (!token) return;
    const payload = decodeSharePayload(token);
    if (!payload) return;
    sharedChartHandled.current = true;
    const birthProfile: BirthProfile = {
      id: "",
      name: payload.n ?? "Anonymous Chart",
      sex: payload.s === "F" ? "female" : "male",
      date: payload.d,
      time: payload.t,
      lat: payload.la,
      lng: payload.ln,
      timezone: payload.tz,
      city: payload.c,
      notes: "",
    };
    const store = useKundaliStore.getState();
    store.setProfile(birthProfile);
    store.setZodiacMode(payload.z);
    if (payload.ay) store.setAyanamsa(payload.ay, payload.ca);
    if (payload.ca !== undefined) store.setCustomAyanamsaDegrees(payload.ca);
    store.setHouseSystem(payload.hs);
    store.setChartStyle(payload.st);
    store.setVarga(payload.vg);
    setAuxiliaryType("divisional");
    setAuxiliaryChartId(`D${payload.vg}`);
    setReferenceName(payload.rl === "moon" ? "Moon" : payload.rl === "sun" ? "Sun" : "Ascendant");
    setCuspSystem(payload.hs);
    setProfileSyncRevision((revision) => revision + 1);
    setSubmittedProfile(birthProfile);
    setSavedProfileId(null);
    setBtrOffsetSeconds(0);
    setSharedChartName(birthProfile.name);
    setSharedChartDismissed(false);
    initialProfileSubmitted.current = true;
    immediateChartRequest.current = true;
    setChartMode("birth");
  }, [setAuxiliaryChartId, setAuxiliaryType, setBtrOffsetSeconds, setChartMode, setCuspSystem, setProfileSyncRevision, setReferenceName, setSavedProfileId, setSharedChartDismissed, setSharedChartName, setSubmittedProfile, immediateChartRequest, initialProfileSubmitted, sharedChartHandled]);

  useEffect(() => {
    const chartId = new URLSearchParams(window.location.search).get("chartId");
    if (sharedChartHandled.current || !chartId || !clerkUserId || openedSavedProfileId.current === chartId) return;
    let isMounted = true;
    void (async () => {
      let savedProfile: SavedProfile | null = consumeSelectedSavedProfileHandoff(clerkUserId, chartId)
        ?? getCachedSavedProfiles(clerkUserId)?.find(({ id }) => id === chartId)
        ?? null;
      if (!savedProfile) savedProfile = await fetchSavedProfile(clerkUserId, chartId);
      if (!isMounted || !savedProfile) {
        if (isMounted) setProfileActionError("That chart is no longer in your saved library. Choose another chart and try again.");
        return;
      }
      openedSavedProfileId.current = chartId;
      const birthProfile: BirthProfile = {
        id: savedProfile.id,
        name: savedProfile.chartName || savedProfile.fullName,
        sex: savedProfile.sex,
        date: savedProfile.dateOfBirth,
        time: savedProfile.timeOfBirth,
        lat: savedProfile.latitude,
        lng: savedProfile.longitude,
        timezone: savedProfile.timezone,
        city: savedProfile.city ?? "",
        notes: savedProfile.notes,
      };
      setProfile(birthProfile);
      setProfileSyncRevision((revision) => revision + 1);
      setBtrOffsetSeconds(0);
      setSavedProfileId(savedProfile.id);
      initialProfileSubmitted.current = true;
      immediateChartRequest.current = true;
      setSubmittedProfile({ ...birthProfile, name: birthProfile.name.trim() || "Birth chart" });
      setChartMode("birth");
      setSelectedDashboardTab("core");
      setVisitedTabs((visited) => retainRecentTabs(visited, "core"));
      startTabTransition(() => setDashboardTab("core"));
      setProfileActionError(null);
      setProfileActionMessage(`Loaded ${birthProfile.name || "saved chart"}. Choose Update chart to save changes.`);
      window.requestAnimationFrame(() => document.getElementById("kundali-charts")?.scrollIntoView({ block: "start", behavior: "smooth" }));
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.delete("chartId");
      window.history.replaceState(window.history.state, "", `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`);
    })().catch((requestError: unknown) => {
      if (isMounted) setProfileActionError(requestError instanceof Error ? requestError.message : "The saved chart could not be opened.");
    });
    return () => { isMounted = false; };
  }, [clerkUserId, setProfile, setProfileSyncRevision, setBtrOffsetSeconds, setSavedProfileId, setSubmittedProfile, setChartMode, setSelectedDashboardTab, setVisitedTabs, startTabTransition, setDashboardTab, setProfileActionError, setProfileActionMessage, immediateChartRequest, initialProfileSubmitted, openedSavedProfileId, sharedChartHandled]);

  useEffect(() => {
    if (sharedChartHandled.current) return;
    let draft: BirthProfile | null = null;
    try {
      const value = window.sessionStorage.getItem(PROFILE_DRAFT_STORAGE_KEY);
      if (!value) return;
      draft = parseProfileDraft(value);
      if (!draft) throw new Error("Saved chart details are invalid.");
      window.sessionStorage.removeItem(PROFILE_DRAFT_STORAGE_KEY);
    } catch {
      setProfileActionError("Your chart details could not be restored. Please re-enter them before saving.");
      return;
    }
    setProfile(draft);
    setProfileSyncRevision((revision) => revision + 1);
    setBtrOffsetSeconds(0);
    setSavedProfileId(draft.id || null);
    initialProfileSubmitted.current = true;
    immediateChartRequest.current = true;
    setSubmittedProfile({ ...draft, name: draft.name.trim() || "Birth chart" });
    setChartMode("birth");
    setSelectedDashboardTab("core");
    setVisitedTabs((visited) => retainRecentTabs(visited, "core"));
    startTabTransition(() => setDashboardTab("core"));
    setProfileActionMessage(draft.id
      ? `Loaded ${draft.name || "saved chart"}. Choose Update chart to save changes.`
      : "Your chart details were restored. Choose Save chart to add them to your account.");
    window.requestAnimationFrame(() => document.getElementById("kundali-charts")?.scrollIntoView({ block: "start", behavior: "smooth" }));
  }, [setProfile, setProfileSyncRevision, setBtrOffsetSeconds, setSavedProfileId, setSubmittedProfile, setChartMode, setSelectedDashboardTab, setVisitedTabs, startTabTransition, setDashboardTab, setProfileActionError, setProfileActionMessage, immediateChartRequest, initialProfileSubmitted, sharedChartHandled]);

  useEffect(() => {
    const previousUserId = previousSavedProfilesUserId.current;
    if (previousUserId && previousUserId !== clerkUserId) clearCachedSavedProfiles(previousUserId);
    previousSavedProfilesUserId.current = clerkUserId ?? null;
  }, [clerkUserId, previousSavedProfilesUserId]);
}
