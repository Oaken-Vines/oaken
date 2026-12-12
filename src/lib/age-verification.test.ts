import { describe, expect, it } from "vitest";
import { isEligibleBirthDate, MINIMUM_AGE, minimumAge } from "./age-verification";

describe("OAKEN age eligibility", () => {
  const today = new Date(2026, 11, 9);
  it("requires the US minimum age of 21", () => {
    expect(MINIMUM_AGE).toBe(21);
    expect(isEligibleBirthDate("2005-12-09", today)).toBe(true);
    expect(isEligibleBirthDate("2005-12-10", today)).toBe(false);
    expect(isEligibleBirthDate("2006-12-09", today)).toBe(false);
  });
  it("rejects invalid and future birth dates", () => {
    expect(isEligibleBirthDate("2000-02-31", today)).toBe(false);
    expect(isEligibleBirthDate("2027-01-01", today)).toBe(false);
    expect(isEligibleBirthDate("", today)).toBe(false);
  });
  it.each(["AB", "MB", "QC"])("requires 18 in %s", (province) => {
    expect(minimumAge("CA", province)).toBe(18);
    expect(isEligibleBirthDate("2008-12-09", today, minimumAge("CA", province))).toBe(true);
    expect(isEligibleBirthDate("2008-12-10", today, minimumAge("CA", province))).toBe(false);
  });
  it.each(["BC", "NB", "NL", "NT", "NS", "NU", "ON", "PE", "SK", "YT"])("requires 19 in %s", (province) => {
    expect(minimumAge("CA", province)).toBe(19);
    expect(isEligibleBirthDate("2007-12-09", today, minimumAge("CA", province))).toBe(true);
    expect(isEligibleBirthDate("2007-12-10", today, minimumAge("CA", province))).toBe(false);
  });
  it("requires a valid Canadian region", () => {
    expect(minimumAge("CA", "")).toBeUndefined();
    expect(minimumAge("CA", "XX")).toBeUndefined();
    expect(minimumAge("US", "")).toBe(21);
  });
});