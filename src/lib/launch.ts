// 30-day launch countdown ends: 23 January 2027, 00:58 India Standard Time.
// Never derive this from Date.now(), browser storage, or deployment time.
export const launchConfig = {
  startAt: "2026-12-23T19:28:00Z",
  launchAt: "2027-01-22T19:28:00Z",
  confirmed: true,
  timeZone: "Asia/Kolkata",
} as const;

export const launchTimestamp = Date.parse(launchConfig.launchAt);
const launchPart = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: launchConfig.timeZone }).format(new Date(launchTimestamp));
// "23 January 2027 · 00:58 IST", always in the launch time zone, whatever the visitor's own.
export const launchDateLabel = `${launchPart({ day: "numeric", month: "long", year: "numeric" })} · ${launchPart({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" })} IST`;

/** Sweep clockwise toward twelve at launch, then stop there. */
export function handAngles(remainingMs: number) {
  const left = Math.max(0, remainingMs);
  const angle = (period: number) => ((period - left % period) % period) * 360 / period;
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