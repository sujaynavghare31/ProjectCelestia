import { afterEach, describe, expect, it, vi } from "vitest";
import { createEphemerisUrl, fetchEphemeris } from "./ephemeris-client";
import type { EphemerisRequest } from "@/lib/kundali-types";

const request = (time: string, date = "2040-01-01"): EphemerisRequest => ({
  date,
  time,
  lat: 19.076,
  lng: 72.8777,
  timezone: "Asia/Kolkata",
  ayanamsa: "Lahiri",
  nodeType: "true",
});

const response = () => new Response(JSON.stringify({ ascendant: {}, planets: [] }), {
  status: 200,
  headers: { "Content-Type": "application/json" },
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("browser ephemeris cache", () => {
  it("passes AbortSignal to fetch and reports abort cleanly", async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")), { once: true });
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const promise = fetchEphemeris(request("03:17:00", "2041-05-06"), controller.signal);
    controller.abort();
    await expect(promise).rejects.toMatchObject({ name: "AbortError" });
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/api/ephemeris"), {
      signal: controller.signal,
    });
  });
  it("defaults houses by zodiac mode and keeps KP requests Placidus", () => {
    const getHouseSystem = (input: EphemerisRequest) =>
      new URL(createEphemerisUrl(input), "http://localhost").searchParams.get("houseSystem");

    expect(getHouseSystem(request("00:00:00"))).toBe("equal");
    expect(getHouseSystem({ ...request("00:00:00"), zodiacMode: "tropical" })).toBe("placidus");
    expect(getHouseSystem({
      ...request("00:00:00"),
      calculationMode: "kp",
      houseSystem: "equal",
    })).toBe("placidus");
  });

  it("deduplicates in-flight requests and caches results for ten minutes", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2040-01-01T00:00:00Z"));
    let resolveResponse!: (value: Response) => void;
    const fetchMock = vi.fn(() => new Promise<Response>((resolve) => {
      resolveResponse = resolve;
    }));
    vi.stubGlobal("fetch", fetchMock);

    const first = fetchEphemeris(request("00:00:00"));
    const concurrent = fetchEphemeris(request("00:00:00"));
    expect(concurrent).toBe(first);
    resolveResponse(response());
    await first;
    fetchMock.mockResolvedValue(response());

    await vi.advanceTimersByTimeAsync(599_999);
    await fetchEphemeris(request("00:00:00"));
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    await fetchEphemeris(request("00:00:00"));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("keeps the most recent 96 response entries", async () => {
    const fetchMock = vi.fn(async () => response());
    vi.stubGlobal("fetch", fetchMock);

    for (let minute = 0; minute < 97; minute += 1) {
      const time = `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}:00`;
      await fetchEphemeris(request(time, "2040-02-01"));
    }

    await fetchEphemeris(request("00:00:00", "2040-02-01"));
    expect(fetchMock).toHaveBeenCalledTimes(98);

    await fetchEphemeris(request("01:36:00", "2040-02-01"));
    expect(fetchMock).toHaveBeenCalledTimes(98);
  });
});
