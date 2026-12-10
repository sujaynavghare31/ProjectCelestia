import { describe, expect, it } from "vitest";
import { dashboardTabFromLocation } from "@/components/dashboard/dashboard-tabs-config";
import { DASHBOARD_PATHS, viewForPath } from "./routes";

describe("dashboard navigation routes", () => {
  it("opens Varshaphal at the Kundali Returns tab", () => {
    expect(DASHBOARD_PATHS.returns).toBe("/varshaphal");
    expect(viewForPath("/varshaphal")).toEqual({ nav: "kundali", dashboardTab: "returns" });
    expect(viewForPath("/varshaphal/")).toEqual({ nav: "kundali", dashboardTab: "returns" });
    expect(dashboardTabFromLocation("/kundali", "?tab=returns").tab).toBe("returns");
  });

  it("keeps existing Kundali and Panchang route destinations", () => {
    expect(viewForPath("/kundali")).toEqual({ nav: "kundali", dashboardTab: "core" });
    expect(viewForPath("/panchang")).toEqual({ nav: "panchang", dashboardTab: null });
  });
});
