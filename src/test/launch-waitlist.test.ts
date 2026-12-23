import { describe, expect, it } from "vitest";
import { countdownParts, handAngles, launchConfig, launchDateLabel, launchTimestamp } from "@/lib/launch";
import { waitlistSchema } from "@/lib/waitlist";

describe("AYANN fixed launch countdown", () => {
  it("has exactly 30 days between start and launch", () => {
    expect(countdownParts(null)).toMatchObject({ d: 30, h: 0, m: 0, s: 0 });
    expect(launchTimestamp - Date.parse(launchConfig.startAt)).toBe(30 * 86400000);
  });
  it("uses the same absolute instant across timezones", () => {
    expect(countdownParts(Date.parse("2027-01-22T20:27:59+01:00"))).toEqual(countdownParts(Date.parse("2027-01-22T19:27:59Z")));
    expect(countdownParts(Date.parse("2027-01-22T19:27:59Z"))).toMatchObject({ d: 0, h: 0, m: 0, s: 1, complete: false });
  });
  it("never goes negative and completes at launch", () => {
    expect(countdownParts(launchTimestamp)).toEqual({ d: 0, h: 0, m: 0, s: 0, complete: true });
    expect(countdownParts(launchTimestamp + 86400000)).toEqual(countdownParts(launchTimestamp));
  });
  it("shows the launch date in India Standard Time", () => {
    expect(launchDateLabel).toBe("23 January 2027 · 00:58 IST");
  });
});
describe("Clockwise watch hands", () => {
  it("reach nine a quarter turn before launch", () => {
    expect(handAngles(15_000)).toMatchObject({ second: 270 });
    expect(handAngles(15 * 60_000)).toMatchObject({ second: 0, minute: 270 });
    expect(handAngles(3 * 3_600_000)).toEqual({ second: 0, minute: 0, hour: 270 });
  });
  it("travel from twelve towards one as time passes", () => {
    for (const unit of [1000, 60_000, 3_600_000]) {
      const before = handAngles(20 * unit), after = handAngles(19 * unit);
      expect(after.second).toBeGreaterThanOrEqual(before.second);
      expect(after.minute).toBeGreaterThanOrEqual(before.minute);
      expect(after.hour).toBeGreaterThan(before.hour);
    }
    expect(handAngles(60_500).second).toBeCloseTo(357);
    expect(handAngles(59_500).second).toBeCloseTo(3);
  });
  it("keep 60 s, 60 min and 12 h per revolution and rest at twelve after launch", () => {
    expect(handAngles(60_000).second).toBe(0);
    expect(handAngles(3_600_000).minute).toBe(0);
    expect(handAngles(12 * 3_600_000).hour).toBe(0);
    expect(handAngles(6 * 3_600_000).hour).toBe(180);
    expect(handAngles(-5000)).toEqual({ second: 0, minute: 0, hour: 0 });
  });
});
describe("Waitlist consent and email", () => {
  it("rejects invalid email", () => { expect(waitlistSchema.safeParse({ email: "not-an-email", consent: true }).success).toBe(false); });
  it("requires explicit consent", () => { expect(waitlistSchema.safeParse({ email: "hello@example.com", consent: false }).success).toBe(false); });
  it("normalizes email for duplicate prevention", () => { expect(waitlistSchema.parse({ email: " HELLO@Example.com ", consent: true }).email).toBe("hello@example.com"); });
});