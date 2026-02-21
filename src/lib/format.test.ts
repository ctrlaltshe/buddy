import { describe, expect, it } from "vitest";
import { normalizeReminderTitle } from "./format";

describe("normalizeReminderTitle", () => {
  it('strips " in mins" from end', () => {
    expect(normalizeReminderTitle("go for a walk in mins")).toBe("go for a walk");
  });

  it('strips " in 10 mins" from end', () => {
    expect(normalizeReminderTitle("go for a walk in 10 mins")).toBe("go for a walk");
  });

  it('strips " in 5 minutes" from end', () => {
    expect(normalizeReminderTitle("take medicine in 5 minutes")).toBe("take medicine");
  });

  it("leaves normal titles unchanged", () => {
    expect(normalizeReminderTitle("go for a walk")).toBe("go for a walk");
    expect(normalizeReminderTitle("take vitamins")).toBe("take vitamins");
  });
});
