import { createServerFn } from "@tanstack/react-start";
import { getRequest, setResponseHeader } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";

export interface ClientUser {
  id: string;
  email: string;
  name: string;
  image: string | null;
}

export interface ClientSession {
  user: ClientUser;
  accessToken: string;
}

function readTokenFromCookie(cookieHeader: string): string | null {
  // Supabase stores tokens in cookies like sb-<ref>-auth-token=base64-... or JSON array.
  // Also support chunked cookies (name.0, name.1) by collecting them.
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
  const rawJoined = [...chunks.entries()].sort((a, b) => Number(a[0]) - Number(b[0])).map(([, v]) => v).join("");
  const raw = decodeURIComponent(rawJoined);
  try {
    const parsed = JSON.parse(raw.startsWith("base64-") ? atob(raw.slice("base64-".length)) : raw);
    if (typeof parsed === "string") return parsed;
    if (Array.isArray(parsed) && typeof parsed[0] === "string") return parsed[0];
    if (parsed && typeof parsed === "object" && typeof parsed.access_token === "string") return parsed.access_token;
  } catch {
    // fall through
  }
  // Sometimes the cookie is just the access token.
  if (raw && raw !== "null" && raw !== "undefined") return raw;
  return null;
}

const getClientSessionFn = createServerFn({ method: "GET" }).handler(async () => {
  setResponseHeader("Cache-Control", "private, no-store");
  const request = getRequest();
  if (!request) return null;

  const authHeader = request.headers.get("authorization");
  const cookieHeader = request.headers.get("cookie") || "";
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : readTokenFromCookie(cookieHeader);
  if (!token) return null;

  const url = String(process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"] ?? "").trim();
  const key = String(
    process.env["SUPABASE_PUBLISHABLE_KEY"] ??
    process.env["SUPABASE_ANON_KEY"] ??
    process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ??
    "",
  ).trim();
  if (!url || !key) return null;

  const tempClient = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error } = await tempClient.auth.getUser(token);
  if (error || !user) return null;

  const meta = (user.user_metadata || {}) as Record<string, unknown>;
  const email = user.email || "";
  return {
    user: {
      id: user.id,
      email,
      name: (meta["full_name"] as string) || (meta["name"] as string) || email,
      image: (meta["avatar_url"] as string) || (meta["picture"] as string) || null,
    },
    accessToken: token,
  } as ClientSession;
});

export async function loadSession(): Promise<ClientSession | null> {
  try {
    return await getClientSessionFn();
  } catch {
    return null;
  }
}
