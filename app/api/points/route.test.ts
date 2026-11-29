import { afterEach, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { GET, POST } from "./route";
import { pointsCache } from "@/lib/server/points-cache";

describe("/api/points", () => {
  afterEach(() => {
    pointsCache.clear();
    vi.restoreAllMocks();
  });

  it("serves the static point catalog with shared cache headers", async () => {
    const response = await GET();

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("public, max-age=3600, s-maxage=86400");
  });

  it("returns 429 with Retry-After after the per-IP burst is exhausted", async () => {
    const ip = `test-${randomUUID()}`;
    const now = Date.now();
    const dateNow = vi.spyOn(Date, "now").mockReturnValue(now);
    const makeRequest = () => new Request("http://localhost/api/points", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-real-ip": ip },
      body: "{}",
    });

    for (let request = 0; request < 60; request += 1) {
      expect((await POST(makeRequest())).status).toBe(400);
    }

    const response = await POST(makeRequest());
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toMatch(/^\d+$/);
  });

  it("keeps the points response cache within its configured LRU bound", () => {
    for (let index = 0; index < 300; index += 1) {
      pointsCache.set(`key-${index}`, { index });
    }

    expect(pointsCache.size).toBe(256);
    expect(pointsCache.get("key-0")).toBeUndefined();
    expect(pointsCache.get("key-299")).toEqual({ index: 299 });
  });
});
