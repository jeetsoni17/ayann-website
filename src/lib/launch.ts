// Owner-confirmed launch: 13 January 2027, 17:42 India Standard Time.
// Never derive this from Date.now(), browser storage, or deployment time.
export const launchConfig = {
  startAt: "2026-12-13T12:12:00Z",
  launchAt: "2027-01-13T12:12:00Z",
  confirmed: true,
  timeZone: "Asia/Kolkata",
} as const;

export const launchTimestamp = Date.parse(launchConfig.launchAt);
export const launchDateLabel = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  hour12: false, timeZone: launchConfig.timeZone,
}).format(new Date(launchTimestamp)) + " IST";

export function countdownParts(now: number | null, target = launchTimestamp) {
  const remaining = now === null ? 31 * 86400 : Math.max(0, Math.ceil((target - now) / 1000));
  return {
    d: Math.floor(remaining / 86400),
    h: Math.floor((remaining % 86400) / 3600),
    m: Math.floor((remaining % 3600) / 60),
    s: remaining % 60,
    complete: now !== null && now >= target,
  };
}