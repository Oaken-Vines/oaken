import { describe, expect, it } from "vitest";
import { launchRegions } from "./launch-regions";

describe("Planned Canadian distribution", () => {
  it("covers all ten provinces", () => {
    expect(launchRegions.map((region) => region.province)).toEqual([
      "Alberta", "British Columbia", "Manitoba", "New Brunswick",
      "Newfoundland and Labrador", "Nova Scotia", "Ontario",
      "Prince Edward Island", "Quebec", "Saskatchewan",
    ]);
  });
  it("keeps every province planned rather than available", () => {
    expect(launchRegions.every((region) => region.status === "planned")).toBe(true);
  });
  it("focuses retail plans on major urban cities in every province", () => {
    expect(launchRegions.every((region) => region.retailFocus === "major urban cities")).toBe(true);
  });
});