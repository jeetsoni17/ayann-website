import { describe, expect, it } from "vitest";
import { countdownParts, launchConfig, launchTimestamp } from "@/lib/launch";
import { waitlistSchema } from "@/lib/waitlist";

describe("AYANN fixed launch countdown", () => {
  it("has exactly 31 days between start and launch", () => {
    expect(launchTimestamp - Date.parse(launchConfig.startAt)).toBe(31 * 86400000);
  });
  it("uses the same absolute instant across timezones", () => {
    expect(countdownParts(Date.parse("2027-01-13T13:11:59+01:00"))).toEqual(countdownParts(Date.parse("2027-01-13T12:11:59Z")));
    expect(countdownParts(Date.parse("2027-01-13T12:11:59Z"))).toMatchObject({ d: 0, h: 0, m: 0, s: 1, complete: false });
  });
  it("never goes negative and completes at launch", () => {
    expect(countdownParts(launchTimestamp)).toEqual({ d: 0, h: 0, m: 0, s: 0, complete: true });
    expect(countdownParts(launchTimestamp + 86400000)).toEqual(countdownParts(launchTimestamp));
  });
});
describe("Waitlist consent and email", () => {
  it("rejects invalid email", () => { expect(waitlistSchema.safeParse({ email: "not-an-email", consent: true }).success).toBe(false); });
  it("requires explicit consent", () => { expect(waitlistSchema.safeParse({ email: "hello@example.com", consent: false }).success).toBe(false); });
  it("normalizes email for duplicate prevention", () => { expect(waitlistSchema.parse({ email: " HELLO@Example.com ", consent: true }).email).toBe("hello@example.com"); });
});