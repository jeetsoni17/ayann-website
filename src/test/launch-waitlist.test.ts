import { describe, expect, it } from "vitest";
import { countdownParts, handAngles, launchDateLabel, launchTimestamp } from "@/lib/launch";
import { waitlistSchema } from "@/lib/waitlist";

describe("AYANN fixed launch countdown", () => {
  it("targets 12:30 AM IST on 14 January", () => {
    expect(countdownParts(null)).toMatchObject({ d: 20, h: 23, m: 32, s: 0 });
    expect(launchTimestamp).toBe(Date.parse("2027-01-14T00:30:00+05:30"));
  });
  it("uses the same absolute instant across timezones", () => {
    expect(countdownParts(Date.parse("2027-01-13T19:59:59+01:00"))).toEqual(countdownParts(Date.parse("2027-01-13T18:59:59Z")));
    expect(countdownParts(Date.parse("2027-01-13T18:59:59Z"))).toMatchObject({ d: 0, h: 0, m: 0, s: 1, complete: false });
  });
  it("never goes negative and completes at launch", () => {
    expect(countdownParts(launchTimestamp)).toEqual({ d: 0, h: 0, m: 0, s: 0, complete: true });
    expect(countdownParts(launchTimestamp + 86400000)).toEqual(countdownParts(launchTimestamp));
  });
  it("shows the launch date in India Standard Time", () => {
    expect(launchDateLabel).toBe("14 January 2027");
  });
});
describe("Watch showing India Standard Time", () => {
  it("shows 5:30 at midnight UTC", () => {
    expect(handAngles(Date.UTC(2026, 11, 28))).toEqual({ hour: 165, minute: 180, second: 0 });
  });
  it("continues clockwise through launch and midnight in India", () => {
    expect(handAngles(launchTimestamp)).toEqual({ hour: 15, minute: 180, second: 0 });
    const midnight = Date.parse("2027-01-15T00:00:00+05:30");
    expect(handAngles(midnight - 500).second).toBe(357);
    expect(handAngles(midnight)).toEqual({ hour: 0, minute: 0, second: 0 });
    expect(handAngles(midnight + 500).second).toBe(3);
  });
});
describe("Waitlist consent and email", () => {
  it("rejects invalid email", () => { expect(waitlistSchema.safeParse({ email: "not-an-email", consent: true }).success).toBe(false); });
  it("requires explicit consent", () => { expect(waitlistSchema.safeParse({ email: "hello@example.com", consent: false }).success).toBe(false); });
  it("normalizes email for duplicate prevention", () => { expect(waitlistSchema.parse({ email: " HELLO@Example.com ", consent: true }).email).toBe("hello@example.com"); });
});