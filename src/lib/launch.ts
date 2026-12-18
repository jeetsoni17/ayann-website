// Owner-confirmed launch: 13 January 2027, 17:42 India Standard Time.
// Never derive this from Date.now(), browser storage, or deployment time.
export const launchConfig = {
  startAt: "2026-12-13T12:12:00Z",
  launchAt: "2027-01-13T12:12:00Z",
  confirmed: true,
  timeZone: "Asia/Kolkata",
} as const;

export const launchTimestamp = Date.parse(launchConfig.launchAt);
const launchPart = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: launchConfig.timeZone }).format(new Date(launchTimestamp));
// "13 January 2027 · 17:42 IST", always in the launch time zone, whatever the visitor's own.
export const launchDateLabel = `${launchPart({ day: "numeric", month: "long", year: "numeric" })} · ${launchPart({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" })} IST`;

/**
 * Watch-hand angles in degrees clockwise from twelve, taken from the time left until launch.
 * As the time left shrinks every angle shrinks, so the hands travel anticlockwise:
 * seconds once per 60 s, minutes once per 60 min, hours once per 12 h. At launch all rest at twelve.
 */
export function handAngles(remainingMs: number) {
  const left = Math.max(0, remainingMs);
  return {
    second: ((left / 1000) % 60) * 6,
    minute: ((left / 60000) % 60) * 6,
    hour: ((left / 3600000) % 12) * 30,
  };
}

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