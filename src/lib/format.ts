/** Formats whole Kenyan Shillings, e.g. "KES 4,500". */
export function formatKES(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return "Price on request";
  return `KES ${Math.round(amount).toLocaleString("en-KE")}`;
}

/**
 * Accepts Kenyan mobile numbers written as 07XXXXXXXX, 01XXXXXXXX, 2547XXXXXXXX or +2547XXXXXXXX
 * and returns them as 2547XXXXXXXX. Anything else returns null.
 */
export function normalizeKenyanPhone(input: string): string | null {
  const cleaned = input.replace(/[\s\-().]/g, "");
  const match = /^(?:\+?254|0)([71]\d{8})$/.exec(cleaned);
  return match?.[1] ? `254${match[1]}` : null;
}

export function displayPhone(phone: string | null | undefined): string {
  if (!phone) return "";
  const normal = normalizeKenyanPhone(phone);
  if (!normal) return phone;
  return `+254 ${normal.slice(3, 6)} ${normal.slice(6, 9)} ${normal.slice(9)}`;
}

export function whatsappLink(number: string | null | undefined, text?: string): string | null {
  if (!number) return null;
  const digits = number.replace(/\D/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

const NAIROBI = "Africa/Nairobi";

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-KE", {
    timeZone: NAIROBI, weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit",
  }).format(new Date(iso));
}
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-KE", { timeZone: NAIROBI, day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
}
export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("en-KE", { timeZone: NAIROBI, hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}

export function slugify(value: string): string {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}

export function titleCase(value: string): string {
  return value.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
