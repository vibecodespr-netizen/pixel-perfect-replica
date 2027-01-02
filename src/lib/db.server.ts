import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getRequest } from "@tanstack/react-start/server";
import { requestAccessToken } from "./token-cookie";

let client: SupabaseClient | undefined;
let publicClient: SupabaseClient | undefined;

function resolveSupabaseUrl(): string | undefined {
  const direct = process.env["SUPABASE_URL"]?.trim() || process.env["VITE_SUPABASE_URL"]?.trim();
  if (direct) return direct.replace(/\/+$/, "");
  const projectId = (process.env["project_id"] || process.env["SUPABASE_PROJECT_ID"] || process.env["VITE_SUPABASE_PROJECT_ID"])?.trim();
  return projectId ? `https://${projectId}.supabase.co` : undefined;
}

function serverKeyFetch(key: string): typeof fetch {
  // New-style opaque keys (sb_secret_/sb_publishable_) are sent as the apikey
  // header only, never as a bearer token equal to the key itself.
  const opaque = key.startsWith("sb_secret_") || key.startsWith("sb_publishable_");
  return (input, init) => {
    const headers = new Headers(typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined);
    if (init?.headers) new Headers(init.headers).forEach((value, header) => headers.set(header, value));
    if (opaque && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
    headers.set("apikey", key);
    return fetch(input, { ...init, headers });
  };
}

/**
 * Trusted server-side client for the owner's own Supabase project (secrets: project_id, secret_key;
 * also accepts the standard Supabase variable names SUPABASE_PROJECT_ID / SUPABASE_SERVICE_ROLE_KEY).
 * It bypasses row-level security, so every caller must enforce access itself.
 */
export function db(): SupabaseClient {
  if (client) return client;
  const finalUrl = resolveSupabaseUrl();
  const secretKey = (process.env["secret_key"] || process.env["SUPABASE_SERVICE_ROLE_KEY"] || process.env["SUPABASE_SECRET_KEY"])?.trim();
  if (!finalUrl || !secretKey) throw new Error("The Supabase server secrets SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are not set.");
  client = createClient(finalUrl, secretKey, { global: { fetch: serverKeyFetch(secretKey) }, auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

/**
 * Server-side client using the publishable/anon key. RLS is enforced exactly
 * as for a browser visitor, which is sufficient for the public catalogue,
 * articles, branches and approved reviews. Keeps the storefront data-driven
 * even when the service-role secret is not configured.
 */
export function publicDb(): SupabaseClient {
  if (publicClient) return publicClient;
  const finalUrl = resolveSupabaseUrl();
  const anonKey = (
    process.env["SUPABASE_PUBLISHABLE_KEY"] ||
    process.env["SUPABASE_ANON_KEY"] ||
    process.env["publishable_key"] ||
    process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ||
    process.env["VITE_SUPABASE_ANON_KEY"]
  )?.trim();
  if (!finalUrl || !anonKey) throw new Error("Public Supabase configuration (SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY) is missing.");
  publicClient = createClient(finalUrl, anonKey, { global: { fetch: serverKeyFetch(anonKey) }, auth: { persistSession: false, autoRefreshToken: false } });
  return publicClient;
}

/** The signed-in user's id; throws when nobody is signed in. */
export async function requireUserId(): Promise<string> {
  const id = await optionalUserId();
  if (!id) throw new Error("Unauthorized");
  return id;
}

/** The signed-in user's id, or null for a guest. Never throws.
 * Verifies the access token against Supabase Auth from either the Bearer header
 * (serverFn RPCs) or the session cookie (SSR requests). */
export async function optionalUserId(): Promise<string | null> {
  try {
    const token = requestAccessToken(getRequest());
    if (!token) return null;
    const { data: { user }, error } = await db().auth.getUser(token);
    if (error || !user) return null;
    return user.id;
  } catch {
    return null;
  }
}

/** Public origin of the site for links other services call back to. */
export function publicOrigin(): string | null {
  const request = getRequest();
  if (!request) return null;
  const origin = request.headers.get("origin");
  if (origin?.startsWith("https://")) return origin;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host || host.startsWith("localhost")) return null;
  return `https://${host}`;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(value: string): boolean {
  return UUID.test(value);
}

/** Emails the project's owner about one customer request. Never throws. */
export async function tellOwner(subject: string, text: string, key: string, replyTo?: string | null): Promise<void> {
  try {
    const resendKey = process.env["RESEND_API_KEY"]?.trim();
    if (resendKey) {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${resendKey}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          from: "Dew Opticals <orders@dewopticals.com>",
          to: [process.env["OWNER_EMAIL"] ?? "dewopticals@gmail.com"],
          subject,
          text,
          ...(replyTo ? { reply_to: replyTo } : {}),
        }),
      });
      if (!res.ok) {
        console.error("Resend owner notification failed", await res.text());
      }
    } else {
      console.log(`[Owner Notification] Subject: ${subject}\n${text}`);
    }
  } catch (error) {
    console.error("Owner notification failed", error);
  }
}
