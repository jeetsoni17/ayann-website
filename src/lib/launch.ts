// Provisional until the owner confirms the start/date/timezone in chat.
// Never derive this from Date.now(), browser storage, or deployment time.
export const launchConfig = {
  startAt: "2026-12-13T12:12:00Z",
  launchAt: "2027-01-13T12:12:00Z",
  confirmed: false,
} as const;

export const launchTimestamp = Date.parse(launchConfig.launchAt);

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