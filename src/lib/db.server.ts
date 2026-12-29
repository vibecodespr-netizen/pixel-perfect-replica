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
  const projectId = (process.env["project_id"] || process.env["SUPABASE_PROJECT_ID"])?.trim();
  const secretKey = (process.env["secret_key"] || process.env["SUPABASE_SERVICE_ROLE_KEY"])?.trim();
  if (!projectId || !secretKey) throw new Error("The Supabase secrets project_id and secret_key are not set.");
  const url = projectId.startsWith("http") ? projectId.replace(/\/+$/, "") : `https://${projectId}.supabase.co`;
  // New-style secret keys are sent as the apikey header only, never as a bearer token.
  const opaque = secretKey.startsWith("sb_secret_");
  const keyFetch: typeof fetch = (input, init) => {
    const headers = new Headers(typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined);
    if (init?.headers) new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    if (opaque && headers.get("Authorization") === `Bearer ${secretKey}`) headers.delete("Authorization");
    headers.set("apikey", secretKey);
    return fetch(input, { ...init, headers });
  };
  client = createClient(url, secretKey, { global: { fetch: keyFetch }, auth: { persistSession: false, autoRefreshToken: false } });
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
    const { lovable } = await import("@/integrations/lovable.server");
    const request = getRequest();
    if (!request) return null;
    const session = await lovable.auth.getClientSession({ request });
    return session?.user.id ?? null;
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
    const { notifyOwner } = await import("@lovable.dev/email-js");
    await notifyOwner(
      { subject, text, ...(replyTo ? { replyTo } : {}) },
      { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: key },
    );
  } catch (error) {
    console.error("Owner notification failed", error);
  }
}
