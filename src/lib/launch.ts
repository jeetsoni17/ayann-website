// Launch countdown ends: 14 January 2027, 00:30 India Standard Time.
// Never derive this from Date.now(), browser storage, or deployment time.
export const launchConfig = {
  startAt: "2026-12-23T19:28:00Z",
  launchAt: "2027-01-13T19:00:00Z",
  confirmed: true,
  timeZone: "Asia/Kolkata",
} as const;

export const launchTimestamp = Date.parse(launchConfig.launchAt);
export const launchDateLabel = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "long",
  timeZone: launchConfig.timeZone,
}).format(launchTimestamp);

// India Standard Time is UTC+05:30 year-round, independent of the visitor's time zone.
export function handAngles(epochMs: number) {
  const istMs = epochMs + 330 * 60_000;
  const angle = (period: number) => (istMs % period) * 360 / period;
  return {
    second: angle(60_000),
    minute: angle(3_600_000),
    hour: angle(43_200_000),
  };
}

export function countdownParts(now: number | null, target = launchTimestamp) {
  const remaining = Math.max(0, Math.ceil((target - (now ?? Date.parse(launchConfig.startAt))) / 1000));
  return {
    d: Math.floor(remaining / 86400),
    h: Math.floor((remaining % 86400) / 3600),
    m: Math.floor((remaining % 3600) / 60),
    s: remaining % 60,
    complete: now !== null && now >= target,
  };
}