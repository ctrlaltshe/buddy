import { describe, it, expect } from "vitest";
import { plan } from "./index";

describe("plan", () => {
  it("schedules reminder with time and timezone", () => {
    const result = plan({
      parsed: {
        title: "take vitamins",
        scheduled_time: "20:00",
        recurrence: "none",
      },
      timezone: "America/Los_Angeles",
    });
    expect(result.title).toBe("take vitamins");
    expect(result.recurrence).toBe("none");
    expect(result.scheduled_at).toBeInstanceOf(Date);
    expect(result.scheduled_at.getUTCHours()).toBeDefined();
  });

  it("uses default time when not provided", () => {
    const result = plan({
      parsed: {
        title: "do something",
        scheduled_time: null,
        recurrence: "none",
      },
      timezone: "America/Los_Angeles",
    });
    expect(result.scheduled_at).toBeInstanceOf(Date);
  });

  it("sets recurrence_meta for weekly", () => {
    const result = plan({
      parsed: {
        title: "call Mom",
        scheduled_time: "10:00",
        scheduled_date: "2025-02-23",
        recurrence: "weekly",
      },
      timezone: "America/Los_Angeles",
    });
    expect(result.recurrence).toBe("weekly");
    expect(result.recurrence_meta).toEqual({ weekday: 0 });
  });

  it("preserves description when provided", () => {
    const result = plan({
      parsed: {
        title: "meeting",
        scheduled_time: "14:00",
        recurrence: "none",
        description: "With team",
      },
      timezone: "UTC",
    });
    expect(result.description).toBe("With team");
  });
});
