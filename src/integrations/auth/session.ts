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

const getClientSessionFn = createServerFn({ method: "GET" }).handler(async () => {
  setResponseHeader("Cache-Control", "private, no-store");
  const request = getRequest();
  if (!request) return null;
  const authHeader = request.headers.get("authorization");
  const cookieHeader = request.headers.get("cookie") || "";
  let token: string | null = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) {
    const match = cookieHeader.match(/sb-[a-z0-9_-]+-auth-token=([^;]+)/);
    if (match && match[1]) {
      try {
        const raw = decodeURIComponent(match[1]);
        const parsed = JSON.parse(raw);
        if (typeof parsed === "string") {
          token = parsed;
        } else if (Array.isArray(parsed) && typeof parsed[0] === "string") {
          token = parsed[0];
        } else if (parsed && typeof parsed === "object" && typeof parsed.access_token === "string") {
          token = parsed.access_token;
        } else {
          token = raw;
        }
      } catch {
        token = match[1];
      }
    }
  }
  if (!token) return null;
  const url = String(process.env["SUPABASE_URL"] ?? "https://example.supabase.co").trim();
  const key = String(process.env["SUPABASE_PUBLISHABLE_KEY"] ?? process.env["secret_key"] ?? "public-key").trim();
  if (!url || !key) return null;
  const tempClient = createClient(url, key, { auth: { persistSession: false } });
  const { data: { user }, error } = await tempClient.auth.getUser(token);
  if (error || !user) return null;
  const meta = (user.user_metadata || {}) as Record<string, any>;
  const email = user.email || "";
  return {
    user: {
      id: user.id,
      email,
      name: meta["full_name"] || meta["name"] || email,
      image: meta["avatar_url"] || meta["picture"] || null,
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
