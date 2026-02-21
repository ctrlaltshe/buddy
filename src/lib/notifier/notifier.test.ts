import { describe, it, expect } from "vitest";
import { formatNotificationCopy } from "./index";

describe("formatNotificationCopy", () => {
  const reminder = { id: "1", title: "take vitamins", description: null };

  it("formats friendly tone (default)", () => {
    expect(formatNotificationCopy({ reminder, tone: "friendly" })).toBe("Reminder: take vitamins");
  });

  it("formats brief tone", () => {
    expect(formatNotificationCopy({ reminder, tone: "brief" })).toBe("take vitamins");
  });

  it("formats professional tone", () => {
    expect(formatNotificationCopy({ reminder, tone: "professional" })).toBe("Reminder: take vitamins");
  });

  it("formats playful tone", () => {
    const out = formatNotificationCopy({ reminder, tone: "playful" });
    expect(out).toContain("forget");
    expect(out).toContain("take vitamins");
  });

  it("handles unknown tone as friendly", () => {
    expect(formatNotificationCopy({ reminder, tone: "other" })).toBe("Reminder: take vitamins");
  });
});
