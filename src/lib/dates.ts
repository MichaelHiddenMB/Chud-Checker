/** Day keys are "YYYY-MM-DD" strings for a calendar day in APP_TZ. */

/** Days run midnight to midnight Colorado time. */
export const APP_TZ = "America/Denver";

function parts(d: Date, tz: string) {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const p: Record<string, number> = {};
  for (const { type, value } of fmt.formatToParts(d)) {
    if (type !== "literal") p[type] = Number(value);
  }
  return p as { year: number; month: number; day: number; hour: number; minute: number; second: number };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** The day key (in tz) that the given instant falls on. */
export function dayKeyOf(instant: Date | number, tz = APP_TZ): string {
  const p = parts(new Date(instant), tz);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

export function todayKey(now = new Date(), tz = APP_TZ): string {
  return dayKeyOf(now, tz);
}

/** Pure calendar arithmetic on a day key. */
export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

/** Offset (ms) of tz from UTC at the given instant; e.g. EST = -5h. */
function tzOffsetMs(instant: number, tz: string): number {
  const p = parts(new Date(instant), tz);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(instant / 1000) * 1000;
}

/** UTC instant of local midnight at the start of the given day in tz. */
export function startOfDay(key: string, tz = APP_TZ): Date {
  const [y, m, d] = key.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d);
  let start = guess - tzOffsetMs(guess, tz);
  // Re-check in case the offset differs at the real start (DST transitions).
  start = guess - tzOffsetMs(start, tz);
  return new Date(start);
}

/** [start, end) of a day in tz as UTC instants. */
export function dayBounds(key: string, tz = APP_TZ): { start: Date; end: Date } {
  return { start: startOfDay(key, tz), end: startOfDay(addDays(key, 1), tz) };
}

/** Inclusive list of day keys from `from` to `to`. */
export function dayRange(from: string, to: string): string[] {
  const out: string[] = [];
  for (let k = from; k <= to; k = addDays(k, 1)) out.push(k);
  return out;
}

export function formatDay(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}
