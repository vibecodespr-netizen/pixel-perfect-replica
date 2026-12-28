// Created by the Lovable Auth integration. Edit to tune SDK options; it is
// only re-created when deleted.
import { createAuthServer, type AuthServer } from "@lovable.dev/lovable-auth-js/server";

import { AUTH_SETUP } from "@/integrations/auth/setup";

let instance: AuthServer | null = null;

export function getAuth(): AuthServer {
  if (!instance) {
    instance = createAuthServer({
      setup: AUTH_SETUP,
      trustRequestOrigin: true,
      errorURL: "/sign-in",
      hooks: {
        session: {
          create: {
            // Runs on every sign-in: keeps the customer profile and applies staff invitations. Must stay idempotent.
            before: async ({ user }) => {
              try {
                const { db } = await import("@/lib/db.server");
                const email = user.email?.toLowerCase() ?? null;
                const { error } = await db().from("profiles").upsert(
                  { user_id: user.id, display_name: user.name ?? user.email ?? null, email },
                  { onConflict: "user_id", ignoreDuplicates: true },
                );
                if (error) console.error("Could not initialize the customer profile", error);
                if (!email) return;
                const { data: invites } = await db().from("invitations").select("id, role").eq("email", email).is("used_at", null);
                for (const invite of (invites ?? []) as { id: string; role: string }[]) {
                  await db().from("user_roles").upsert({ user_id: user.id, role: invite.role }, { onConflict: "user_id,role", ignoreDuplicates: true });
                  await db().from("invitations").update({ used_at: new Date().toISOString() }).eq("id", invite.id);
                }
              } catch (error) {
                console.error("Sign-in profile setup failed", error);
              }
            },
          },
        },
      },
    });
  }
  return instance;
}
