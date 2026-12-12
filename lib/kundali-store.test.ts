import { afterEach, describe, expect, it } from "vitest";
import { formatBtrOffset, getBirthDateTimeDefaults, getCurrentBirthDateTime, shiftTime, useKundaliStore } from "./kundali-store";

const initialStoreState = useKundaliStore.getState();

afterEach(() => {
  useKundaliStore.setState(initialStoreState, true);
});

describe("chart settings store", () => {
  it("defaults to Vedic Nirayana, Lahiri, and Equal houses", () => {
    expect(useKundaliStore.getState()).toMatchObject({
      zodiacMode: "sidereal",
      ayanamsa: "lahiri",
      houseSystem: "equal",
    });
  });

  it("switches house defaults with zodiac mode", () => {
    const state = useKundaliStore.getState();

    state.setZodiacMode("tropical");
    expect(useKundaliStore.getState()).toMatchObject({ zodiacMode: "tropical", houseSystem: "placidus" });

    useKundaliStore.getState().setZodiacMode("sidereal");
    expect(useKundaliStore.getState()).toMatchObject({ zodiacMode: "sidereal", houseSystem: "equal" });
  });

  it("seeds custom ayanamsa from the active chart and preserves edited offsets", () => {
    const state = useKundaliStore.getState();
    state.setAyanamsa("custom", 24.23786);
    expect(useKundaliStore.getState()).toMatchObject({
      ayanamsa: "custom",
      customAyanamsaDegrees: 24.2379,
      customAyanamsaInitialized: false,
    });

    useKundaliStore.getState().setCustomAyanamsaDegrees(31.123456);
    useKundaliStore.getState().setAyanamsa("lahiri");
    useKundaliStore.getState().setAyanamsa("custom", 22);
    expect(useKundaliStore.getState()).toMatchObject({
      customAyanamsaDegrees: 31.1235,
      customAyanamsaInitialized: true,
    });
  });

  it("remembers manual house-system choices independently in each zodiac mode", () => {
    useKundaliStore.getState().setHouseSystem("placidus");
    useKundaliStore.getState().setZodiacMode("tropical");
    expect(useKundaliStore.getState().houseSystem).toBe("placidus");

    useKundaliStore.getState().setHouseSystem("carter");
    useKundaliStore.getState().setZodiacMode("sidereal");
    expect(useKundaliStore.getState().houseSystem).toBe("placidus");

    useKundaliStore.getState().setZodiacMode("tropical");
    expect(useKundaliStore.getState().houseSystem).toBe("carter");
  });

  it("shows the Part of Fortune by default", () => {
    expect(useKundaliStore.getState().viewPreferences.showFortune).toBe(true);
  });

  it("commits calculation, language, and view settings in one shared state update", () => {
    const state = useKundaliStore.getState();
    const previousSettings = {
      ayanamsa: state.ayanamsa,
      zodiacMode: state.zodiacMode,
      customAyanamsaDegrees: state.customAyanamsaDegrees,
      houseSystem: state.houseSystem,
      carterZodiac: state.carterZodiac,
      language: state.language,
      viewPreferences: state.viewPreferences,
    };

    state.setChartSettings({
      ayanamsa: "raman",
      zodiacMode: "tropical",
      customAyanamsaDegrees: 23.5,
      houseSystem: "carter",
      carterZodiac: "nirayanaB",
      language: "hi",
      viewPreferences: { ...state.viewPreferences, showHouseLabels: true },
    });

    expect(useKundaliStore.getState()).toMatchObject({
      ayanamsa: "raman",
      zodiacMode: "tropical",
      customAyanamsaDegrees: 23.5,
      houseSystem: "carter",
      carterZodiac: "nirayanaB",
      language: "hi",
      viewPreferences: { showHouseLabels: true },
    });

    useKundaliStore.getState().setChartSettings(previousSettings);
  });
});

describe("getCurrentBirthDateTime", () => {
  it("starts with a blank chart name, Male selected, and no sample birth date or time", () => {
    expect(useKundaliStore.getState().profile).toMatchObject({
      name: "",
      date: "",
      time: "",
      sex: "male",
      city: "Mumbai",
      lat: 19.076,
      lng: 72.8777,
      timezone: "Asia/Kolkata",
    });
  });

  it("uses the current date and wall-clock time in Mumbai", () => {
    expect(getCurrentBirthDateTime(new Date("2026-11-08T02:31:40.000Z"))).toEqual({
      date: "2026-11-08",
      time: "08:01:40",
    });
  });

  it("uses the selected profile timezone when resetting to Now", () => {
    expect(getCurrentBirthDateTime(new Date("2026-11-08T02:31:40.000Z"), "America/New_York")).toEqual({
      date: "2026-11-07",
      time: "21:31:40",
    });
  });

  it("replaces the pre-existing sample date and time with current Mumbai values", () => {
    expect(getBirthDateTimeDefaults(
      { date: "1996-08-31", time: "09:30:00" },
      new Date("2026-11-08T02:31:40.000Z"),
    )).toEqual({ date: "2026-11-08", time: "08:01:40" });
  });

  it("preserves a user-entered birth date and time", () => {
    expect(getBirthDateTimeDefaults(
      { date: "1995-08-31", time: "09:30:00" },
      new Date("2026-11-08T02:31:40.000Z"),
    )).toBeNull();
  });
});

describe("birth time rectification", () => {
  it("rolls across month, year, and leap-year boundaries without changing clock time", () => {
    expect(shiftTime("2026-03-01", "09:30:00", -86400)).toEqual({ date: "2026-02-28", time: "09:30:00" });
    expect(shiftTime("2026-01-01", "09:30:00", -86400)).toEqual({ date: "2025-12-31", time: "09:30:00" });
    expect(shiftTime("2024-02-29", "09:30:00", -86400)).toEqual({ date: "2024-02-28", time: "09:30:00" });
    expect(shiftTime("2024-02-28", "09:30:00", 86400)).toEqual({ date: "2024-02-29", time: "09:30:00" });
  });

  it("formats offsets as human-readable days and minutes", () => {
    expect(formatBtrOffset(0)).toBe("");
    expect(formatBtrOffset(86400)).toBe("+1 day");
    expect(formatBtrOffset(-86400 - 300)).toBe("-1 day 5 min");
    expect(formatBtrOffset(120)).toBe("+2 min");
  });
});
