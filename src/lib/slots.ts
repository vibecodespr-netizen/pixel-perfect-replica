import type { BranchHours, DayKey } from "./types";

/** Kenya is UTC+3 all year (no daylight saving). */
export const NAIROBI_OFFSET = "+03:00";
export const SLOT_STEP_MINUTES = 30;
export const MAX_DAYS_AHEAD = 45;
const DAY_KEYS: DayKey[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

export function dayKeyOf(date: string): DayKey {
  return DAY_KEYS[new Date(`${date}T12:00:00${NAIROBI_OFFSET}`).getUTCDay()] ?? "mon";
}
export function toInstant(date: string, time: string): Date {
  return new Date(`${date}T${time}:00${NAIROBI_OFFSET}`);
}
/** Today's date in Nairobi as YYYY-MM-DD. */
export function nairobiDate(now: Date, addDays = 0): string {
  return new Date(now.getTime() + 3 * 3600_000 + addDays * 86_400_000).toISOString().slice(0, 10);
}
function minutes(time: string): number {
  const [h, m] = time.split(":");
  return Number(h) * 60 + Number(m);
}
function clock(total: number): string {
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** Start times on which a visit of `duration` minutes fits inside the day's opening hours. */
export function daySlots(hours: BranchHours, date: string, duration: number): string[] {
  const range = hours[dayKeyOf(date)];
  if (!range) return [];
  const open = minutes(range[0]);
  const close = minutes(range[1]);
  const out: string[] = [];
  for (let t = open; t + duration <= close; t += SLOT_STEP_MINUTES) out.push(clock(t));
  return out;
}

export interface Busy { starts_at: string; ends_at: string }

/**
 * Bookable start times for a date: inside opening hours, not in the past (with one hour's notice),
 * and with fewer overlapping bookings than the branch has staff on duty (`capacity`).
 */
export function availableSlots(opts: {
  hours: BranchHours; date: string; duration: number; busy: Busy[]; capacity: number; now: Date; closed?: boolean;
}): string[] {
  if (opts.closed) return [];
  const today = nairobiDate(opts.now);
  if (opts.date < today || opts.date > nairobiDate(opts.now, MAX_DAYS_AHEAD)) return [];
  const earliest = opts.now.getTime() + 3600_000;
  return daySlots(opts.hours, opts.date, opts.duration).filter((time) => {
    const start = toInstant(opts.date, time).getTime();
    if (start < earliest) return false;
    const end = start + opts.duration * 60_000;
    const overlapping = opts.busy.filter((b) => new Date(b.starts_at).getTime() < end && new Date(b.ends_at).getTime() > start).length;
    return overlapping < Math.max(opts.capacity, 1);
  });
}

/** Customers may reschedule or cancel until `cutoffHours` before the visit. */
export function canModifyAppointment(startsAt: string, status: string, now: Date, cutoffHours: number): boolean {
  if (status !== "booked" && status !== "confirmed") return false;
  return new Date(startsAt).getTime() - now.getTime() >= cutoffHours * 3600_000;
}
