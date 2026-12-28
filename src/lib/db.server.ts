import type { SupabaseClient } from "@supabase/supabase-js";
import { getRequest } from "@tanstack/react-start/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

/** Service-role client for trusted server code. Callers must enforce access themselves. */
export function db(): SupabaseClient {
  return supabaseAdmin as unknown as SupabaseClient;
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
