export const MINIMUM_AGE = 21;
export const CANADIAN_REGIONS = [
  { code: "AB", name: "Alberta", age: 18 },
  { code: "BC", name: "British Columbia", age: 19 },
  { code: "MB", name: "Manitoba", age: 18 },
  { code: "NB", name: "New Brunswick", age: 19 },
  { code: "NL", name: "Newfoundland and Labrador", age: 19 },
  { code: "NT", name: "Northwest Territories", age: 19 },
  { code: "NS", name: "Nova Scotia", age: 19 },
  { code: "NU", name: "Nunavut", age: 19 },
  { code: "ON", name: "Ontario", age: 19 },
  { code: "PE", name: "Prince Edward Island", age: 19 },
  { code: "QC", name: "Quebec", age: 18 },
  { code: "SK", name: "Saskatchewan", age: 19 },
  { code: "YT", name: "Yukon", age: 19 },
] as const;

export function minimumAge(country: string, province: string): number | undefined {
  if (country === "US") return 21;
  if (country === "CA") return CANADIAN_REGIONS.find((region) => region.code === province)?.age;
  return undefined;
}

export function isEligibleBirthDate(value: string, today = new Date(), requiredAge = MINIMUM_AGE): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  if (year === undefined || month === undefined || day === undefined) return false;
  const birth = new Date(year, month - 1, day);
  if (birth.getFullYear() !== year || birth.getMonth() !== month - 1 || birth.getDate() !== day) return false;
  if (year < 1900 || birth > today) return false;
  const age = today.getFullYear() - year - (today.getMonth() < month - 1 || (today.getMonth() === month - 1 && today.getDate() < day) ? 1 : 0);
  return age >= requiredAge;
}