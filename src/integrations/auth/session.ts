import { createServerFn } from "@tanstack/react-start";
import { getRequest, setResponseHeader } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { requestAccessToken } from "@/lib/token-cookie";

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
  const token = requestAccessToken(getRequest());
  if (!token) return null;

  const url = String(process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"] ?? "").trim();
  const key = String(
    process.env["SUPABASE_PUBLISHABLE_KEY"] ??
    process.env["SUPABASE_ANON_KEY"] ??
    process.env["publishable_key"] ??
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
