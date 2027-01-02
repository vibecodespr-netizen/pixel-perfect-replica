import { supabase } from "@/integrations/supabase/client";
import React, { useEffect, useState, type ReactNode } from "react";
import type { ClientSession, ClientUser } from "./session";

export type { ClientSession, ClientUser };

const AUTH_COOKIE = "sb-dew-auth-token";

function syncAuthCookie(token: string | null) {
  if (typeof document === "undefined") return;
  const secure = typeof location !== "undefined" && location.protocol === "https:" ? "; Secure" : "";
  if (token) {
    // Non-HttpOnly mirror so SSR loaders can identify the user; server still verifies the token.
    document.cookie = `${AUTH_COOKIE}=${encodeURIComponent(token)}; Path=/; SameSite=Lax${secure}; Max-Age=${60 * 60 * 24 * 7}`;
  } else {
    document.cookie = `${AUTH_COOKIE}=; Path=/; SameSite=Lax${secure}; Max-Age=0`;
  }
}

function toSession(s: { access_token: string; user: { id: string; email?: string | null; user_metadata?: Record<string, unknown> } }): ClientSession {
  const u = s.user;
  const meta = (u.user_metadata || {}) as Record<string, unknown>;
  const email = u.email ?? "";
  return {
    user: {
      id: u.id,
      email,
      name: (meta["full_name"] as string) || (meta["name"] as string) || email,
      image: (meta["avatar_url"] as string) || (meta["picture"] as string) || null,
    },
    accessToken: s.access_token,
  };
}

export function useSession() {
  const [session, setSession] = useState<ClientSession | null>(null);
  const [isPending, setIsPending] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      if (s?.user) {
        syncAuthCookie(s.access_token);
        setSession(toSession(s as never));
      } else {
        syncAuthCookie(null);
        setSession(null);
      }
      setIsPending(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, s) => {
      if (s?.user) {
        syncAuthCookie(s.access_token);
        setSession(toSession(s as never));
        if (event === "SIGNED_IN") {
          try {
            const u = s.user;
            const meta = (u.user_metadata || {}) as Record<string, unknown>;
            const email = (u.email ?? "").toLowerCase();
            const emailName = email.split("@")[0] ?? "Customer";
            const displayName = ((meta["full_name"] as string) || (meta["name"] as string) || emailName || "Customer").trim() || "Customer";
            await supabase.from("profiles").upsert({
              user_id: u.id,
              display_name: displayName,
              updated_at: new Date().toISOString(),
            }, { onConflict: "user_id" });
            if (email) {
              const { data: invite } = await supabase.from("invitations").select("role").eq("email", email).maybeSingle();
              if (invite && (invite.role === "staff" || invite.role === "admin")) {
                await supabase.from("user_roles").upsert({ user_id: u.id, role: invite.role }, { onConflict: "user_id,role" });
              }
            }
          } catch (err) {
            console.error("Profile/invite sync failed after sign-in", err);
          }
        }
      } else {
        syncAuthCookie(null);
        setSession(null);
      }
      setIsPending(false);
    });

    return () => { subscription.unsubscribe(); };
  }, []);

  return { data: session, isPending, error: null };
}

const dummySessionState = { id: "1", userId: "1", expiresAt: new Date(), token: "1" } as never;

export const authClient = {
  useSession,
  signIn: async () => ({ data: null, error: null } as never),
  signUp: async () => ({ data: null, error: null } as never),
  signOut: async () => ({ error: null }),
  getSession: async () => dummySessionState,
  refreshUser: async () => dummySessionState,
  requestAccessToken: async () => null,
  accessTokenProvider: () => ({ get: async () => null }),
  getAccountURL: () => "#",
  openAccount: () => ({} as never),
};

export function AuthSessionProvider(_props: { client?: unknown; session?: ClientSession | null; children: ReactNode }) {
  return React.createElement(React.Fragment, null, _props.children);
}

export function SignOutButton({ onSignedOut, children }: { callbackURL?: string; onSignedOut?: () => void; onError?: (e: Error) => void; client?: unknown; children: ReactNode }) {
  const handleSignOut = async () => {
    syncAuthCookie(null);
    await supabase.auth.signOut();
    if (onSignedOut) onSignedOut();
    window.location.href = "/";
  };
  return React.createElement("span", { onClick: handleSignOut, className: "inline-block cursor-pointer" }, children);
}

export function ManageAccountButton({ children }: { locale?: string; onError?: (e: Error) => void; client?: unknown; children: ReactNode }) {
  return React.createElement("span", { className: "inline-block cursor-pointer" }, children);
}
