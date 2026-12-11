"use client";

import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { fetchEphemeris, createEphemerisUrl } from "@/lib/astrology/ephemeris-client";
import { readSavedAstrologyConfig } from "@/lib/astrology/config-storage";
import { getCurrentBirthDateTime, type BirthProfile } from "@/lib/kundali-store";
import type { EphemerisResponse, HouseSystem, ZodiacMode } from "@/lib/kundali-types";
import type { DashboardTab } from "@/components/dashboard/dashboard-tabs-config";

type AuxiliaryType = "divisional" | "transit" | "solar" | "tajika" | "progressions";

export function useEphemerisSync({
  profile,
  submittedProfile,
  ayanamsa,
  zodiacMode,
  customAyanamsaDegrees,
  nodeType,
  houseSystem,
  auxiliaryType,
  targetAge,
  ageMode,
  chartMode,
  overlayTransits,
  dashboardTab,
  transitMode,
  transitDate,
  transitTime,
  transitRefreshKey,
  immediateChartRequest,
  btrFetchDebounce,
}: {
  profile: BirthProfile;
  submittedProfile: BirthProfile | null;
  ayanamsa: string;
  zodiacMode: ZodiacMode;
  customAyanamsaDegrees: number;
  nodeType: "true" | "mean";
  houseSystem: HouseSystem;
  auxiliaryType: AuxiliaryType;
  targetAge: number;
  ageMode: "completed" | "ongoing";
  chartMode: "transit" | "birth";
  overlayTransits: boolean;
  dashboardTab: DashboardTab;
  transitMode: "current" | "specific";
  transitDate: string;
  transitTime: string;
  transitRefreshKey: number;
  immediateChartRequest: MutableRefObject<boolean>;
  btrFetchDebounce: MutableRefObject<boolean>;
}) {
  const [data, setData] = useState<EphemerisResponse | null>(null);
  const [transitData, setTransitData] = useState<EphemerisResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [transitLoading, setTransitLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transitError, setTransitError] = useState<string | null>(null);

  useEffect(() => {
    if (!submittedProfile?.date || !submittedProfile.time) {
      setData(null);
      setError(null);
      setLoading(false);
      return;
    }

    let isMounted = true;
    setLoading(true);
    setError(null);
    const requestDelay = immediateChartRequest.current ? 0 : btrFetchDebounce.current ? 120 : 100;
    btrFetchDebounce.current = false;
    const abortController = new AbortController();
    const timeout = window.setTimeout(async () => {
      immediateChartRequest.current = false;
      try {
        const input = {
          date: submittedProfile.date,
          time: submittedProfile.time,
          lat: submittedProfile.lat,
          lng: submittedProfile.lng,
          timezone: submittedProfile.timezone,
          ayanamsa,
          zodiacMode,
          customAyanamsaDegrees,
          nodeType,
          houseSystem,
          dashaSeed: "moon" as const,
          avasthaConfig: readSavedAstrologyConfig()?.avastha,
          ...(auxiliaryType === "solar" || auxiliaryType === "tajika" ? { targetAge, ageMode } : {}),
        };
        const chartName = submittedProfile.name.trim();
        const nameFirstLetter = chartName && chartName !== "Current transit"
          ? Array.from(chartName)[0]
          : undefined;
        const result = await fetchEphemeris({
          ...input,
          ...(nameFirstLetter ? { nameFirstLetter, gender: submittedProfile.sex } : {}),
        }, abortController.signal);
        if (isMounted) setData(result);
      } catch (requestError) {
        if (requestError instanceof DOMException && requestError.name === "AbortError") return;
        if (isMounted) setError(requestError instanceof Error ? requestError.message : "Unable to calculate this chart.");
      } finally {
        if (isMounted) setLoading(false);
      }
    }, requestDelay);
    return () => {
      isMounted = false;
      abortController.abort();
      window.clearTimeout(timeout);
    };
  }, [submittedProfile, ayanamsa, zodiacMode, customAyanamsaDegrees, nodeType, houseSystem, auxiliaryType, targetAge, ageMode, immediateChartRequest, btrFetchDebounce]);

  useEffect(() => {
    let isMounted = true;
    const shouldFetchTransit = chartMode === "transit" || overlayTransits || dashboardTab === "transit-calendar";
    if (!shouldFetchTransit) {
      setTransitLoading(false);
      return () => { isMounted = false; };
    }

    setTransitLoading(true);
    setTransitError(null);
    const selectedTransit = transitMode === "specific"
      ? { date: transitDate, time: transitTime }
      : submittedProfile?.name === "Current transit"
        ? { date: submittedProfile.date, time: submittedProfile.time }
        : getCurrentBirthDateTime();
    const sharedRequestOptions = {
      lat: profile.lat,
      lng: profile.lng,
      timezone: profile.timezone,
      ayanamsa,
      zodiacMode,
      customAyanamsaDegrees,
      nodeType,
      houseSystem,
      dashaSeed: "moon" as const,
      avasthaConfig: readSavedAstrologyConfig()?.avastha,
    };
    const submittedName = submittedProfile?.name.trim() ?? "";
    const nameFirstLetter = submittedName && submittedName !== "Current transit"
      ? Array.from(submittedName)[0]
      : undefined;
    const transitInput = {
      ...sharedRequestOptions,
      date: selectedTransit.date,
      time: selectedTransit.time,
      ...(submittedProfile && createEphemerisUrl({
        ...sharedRequestOptions,
        date: selectedTransit.date,
        time: selectedTransit.time,
      }) === createEphemerisUrl({
        ...sharedRequestOptions,
        date: submittedProfile.date,
        time: submittedProfile.time,
      }) && nameFirstLetter ? { nameFirstLetter, gender: submittedProfile.sex } : {}),
    };
    const birthInput = submittedProfile ? {
      ...sharedRequestOptions,
      date: submittedProfile.date,
      time: submittedProfile.time,
      ...(auxiliaryType === "solar" || auxiliaryType === "tajika" ? { targetAge, ageMode } : {}),
      ...(nameFirstLetter ? { nameFirstLetter, gender: submittedProfile.sex } : {}),
    } : null;
    if (birthInput && createEphemerisUrl(birthInput) === createEphemerisUrl(transitInput)) {
      if (data && createEphemerisUrl(data.input) === createEphemerisUrl(transitInput)) {
        setTransitData(data);
        setTransitLoading(false);
        return () => { isMounted = false; };
      }
      if (loading) return () => { isMounted = false; };
    }

    const abortController = new AbortController();
    const requestDelay = btrFetchDebounce.current ? 120 : 100;
    btrFetchDebounce.current = false;
    const timeout = window.setTimeout(async () => {
      try {
        const result = await fetchEphemeris(transitInput, abortController.signal);
        if (isMounted) setTransitData(result);
      } catch (requestError) {
        if (requestError instanceof DOMException && requestError.name === "AbortError") return;
        if (isMounted) setTransitError(requestError instanceof Error ? requestError.message : "Unable to calculate current transits.");
      } finally {
        if (isMounted) setTransitLoading(false);
      }
    }, requestDelay);
    return () => {
      isMounted = false;
      abortController.abort();
      window.clearTimeout(timeout);
    };
  }, [profile.lat, profile.lng, profile.timezone, submittedProfile, transitDate, transitTime, transitMode, ayanamsa, zodiacMode, customAyanamsaDegrees, nodeType, houseSystem, auxiliaryType, targetAge, ageMode, transitRefreshKey, chartMode, overlayTransits, dashboardTab, data, loading, btrFetchDebounce]);

  return { data, setData, transitData, setTransitData, loading, setLoading, transitLoading, setTransitLoading, error, setError, transitError, setTransitError };
}
