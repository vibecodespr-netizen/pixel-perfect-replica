/** Helpers for reading URL search params safely: unknown or malformed values are dropped, never thrown. */
export function str(search: Record<string, unknown>, key: string, max = 80): string | undefined {
  const v = search[key];
  if (typeof v === "number") return String(v);
  return typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined;
}
export function num(search: Record<string, unknown>, key: string): number | undefined {
  const n = Number(search[key]);
  return search[key] !== undefined && search[key] !== "" && Number.isFinite(n) && n >= 0 ? Math.floor(n) : undefined;
}
export function flag(search: Record<string, unknown>, key: string): true | undefined {
  const v = search[key];
  return v === true || v === "true" || v === 1 || v === "1" ? true : undefined;
}
/** Drops undefined keys so optional search fields are omitted from the URL. */
export function compact<T extends Record<string, unknown>>(o: T): { [K in keyof T]?: Exclude<T[K], undefined> } {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) if (v !== undefined) out[k] = v;
  return out as { [K in keyof T]?: Exclude<T[K], undefined> };
}
