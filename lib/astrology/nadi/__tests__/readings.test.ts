import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { d150Sign, portalNadiReading, readNadiNotesFromXlsx } from "../readings";

describe("Chandra Kala Nadi readings", () => {
  it("reads notes from the workbook", async () => {
    const file = readFileSync(join(__dirname, "sample-notes.xlsx"));
    const notes = await readNadiNotesFromXlsx(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
    expect(Object.keys(notes)).toEqual(["Virgo|138"]);
    expect(notes["Virgo|138"].note).toBe("Test note & <check>");
    expect(notes["Virgo|138"].summary).toMatch(/marriage around 30/);
  });
  it("portal reading matches the workbook's D150 column (Virgo part 138 → Aquarius, Saturn)", () => {
    expect(d150Sign(5, 138)).toBe(10);
    expect(portalNadiReading(5, 138).lord).toBe("Saturn");
  });
});
