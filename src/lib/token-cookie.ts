/**
 * Reads a Supabase access token from request cookies.
 * Handles Supabase's `sb-<ref>-auth-token` / `sb-dew-auth-token` cookies,
 * including chunked cookies (name.0, name.1, ...) and base64-encoded values.
 */
export function readTokenFromCookie(cookieHeader: string): string | null {
  const chunks = new Map<string, string>();
  for (const part of cookieHeader.split(/;\s*/)) {
    const eq = part.indexOf("=");
    if (eq < 1) continue;
    const name = part.slice(0, eq);
    const value = part.slice(eq + 1);
    const m = name.match(/^(sb-[a-z0-9_-]+-auth-token)(?:\.(\d+))?$/i);
    if (!m) continue;
    chunks.set(m[2] ?? "0", value);
  }
  if (chunks.size === 0) return null;

  const rawJoined = [...chunks.entries()]
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .map(([, v]) => v)
    .join("");
  let raw: string;
  try {
    raw = decodeURIComponent(rawJoined);
  } catch {
    raw = rawJoined;
  }
  try {
    const decoded = raw.startsWith("base64-") ? atob(raw.slice("base64-".length)) : raw;
    const parsed = JSON.parse(decoded);
    if (typeof parsed === "string") return parsed;
    if (Array.isArray(parsed) && typeof parsed[0] === "string") return parsed[0];
    if (parsed && typeof parsed === "object" && typeof parsed.access_token === "string") {
      return parsed.access_token;
    }
  } catch {
    // fall through to raw token
  }
  return raw && raw !== "null" && raw !== "undefined" ? raw : null;
}

export function requestAccessToken(request: Request | null | undefined): string | null {
  if (!request) return null;
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  return readTokenFromCookie(request.headers.get("cookie") ?? "");
}
