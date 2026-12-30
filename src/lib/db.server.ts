import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getRequest } from "@tanstack/react-start/server";

let client: SupabaseClient | undefined;

/**
 * Trusted server-side client for the owner's own Supabase project (secrets: project_id, secret_key;
 * also accepts the standard Supabase variable names SUPABASE_PROJECT_ID / SUPABASE_SERVICE_ROLE_KEY).
 * It bypasses row-level security, so every caller must enforce access itself.
 */
export function db(): SupabaseClient {
  if (client) return client;
  const supabaseUrl = (process.env["SUPABASE_URL"])?.trim();
  const projectIdEnv = (process.env["project_id"] || process.env["SUPABASE_PROJECT_ID"])?.trim();
  const secretKey = (process.env["secret_key"] || process.env["SUPABASE_SERVICE_ROLE_KEY"])?.trim();
  
  let url = projectIdEnv;
  if (!url && supabaseUrl) {
    url = supabaseUrl;
  }
  if (!url || !secretKey) throw new Error("The Supabase secrets project_id/SUPABASE_URL and secret_key/SUPABASE_SERVICE_ROLE_KEY are not set.");
  
  const finalUrl = url.startsWith("http") ? url.replace(/\/+$/, "") : `https://${url}.supabase.co`;
  // New-style secret keys are sent as the apikey header only, never as a bearer token.
  const opaque = secretKey.startsWith("sb_secret_");
  const keyFetch: typeof fetch = (input, init) => {
    const headers = new Headers(typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined);
    if (init?.headers) new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    if (opaque && headers.get("Authorization") === `Bearer ${secretKey}`) headers.delete("Authorization");
    headers.set("apikey", secretKey);
    return fetch(input, { ...init, headers });
  };
  client = createClient(finalUrl, secretKey, { global: { fetch: keyFetch }, auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

/** The signed-in user's id; throws when nobody is signed in. */
export async function requireUserId(): Promise<string> {
  const id = await optionalUserId();
  if (!id) throw new Error("Unauthorized");
  return id;
}

/** The signed-in user's id, or null for a guest. Never throws. */
export async function optionalUserId(): Promise<string | null> {
  try {
    const request = getRequest();
    if (!request) return null;
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) return null;
    const token = authHeader.slice(7);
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
