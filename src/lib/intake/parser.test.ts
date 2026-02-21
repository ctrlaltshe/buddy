import { describe, it, expect } from "vitest";
import { parseIntentFallback } from "./parser";

describe("parseIntentFallback", () => {
  it("extracts title and time from 'remind me to take vitamins at 8pm'", () => {
    const result = parseIntentFallback("remind me to take vitamins at 8pm");
    expect(result.title).toBe("take vitamins");
    expect(result.scheduled_time).toBe("20:00");
    expect(result.recurrence).toBe("none");
  });

  it("extracts title and time from 'remind me at 7am to exercise'", () => {
    const result = parseIntentFallback("remind me at 7am to exercise");
    expect(result.title).toContain("exercise");
    expect(result.scheduled_time).toBe("07:00");
  });

  it("detects daily recurrence", () => {
    const result = parseIntentFallback("remind me to take pills every morning at 9");
    expect(result.recurrence).toBe("daily");
    expect(result.scheduled_time).toBe("09:00");
  });

  it("detects weekly recurrence", () => {
    const result = parseIntentFallback("remind me to call Mom every week on Sunday");
    expect(result.recurrence).toBe("weekly");
  });

  it("detects weekdays recurrence", () => {
    const result = parseIntentFallback("remind me to stand up weekdays at 10am");
    expect(result.recurrence).toBe("weekdays");
  });

  it("returns a default title when nothing extracted", () => {
    const result = parseIntentFallback("remind me");
    expect(result.title).toBe("Reminder");
  });

  it("parses 'in N mins' and sets title without the phrase", () => {
    const result = parseIntentFallback("remind me to go for a walk in 10 mins");
    expect(result.title).toBe("go for a walk");
    expect(result.relative_minutes).toBe(10);
  });

  it("parses 'from now' and 'now' as relative_minutes 0", () => {
    const fromNow = parseIntentFallback("water plants from now");
    expect(fromNow.title).toBe("water plants");
    expect(fromNow.relative_minutes).toBe(0);
    const now = parseIntentFallback("remind me to stretch now");
    expect(now.title).toBe("stretch");
    expect(now.relative_minutes).toBe(0);
  });

  it("trims and caps input length", () => {
    const long = "remind me to x at 8pm " + "x".repeat(600);
    const result = parseIntentFallback(long);
    expect(result.title).toBeDefined();
    expect(result.scheduled_time).toBe("20:00");
  });
});
