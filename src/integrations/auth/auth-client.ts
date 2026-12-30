import { supabase } from "@/integrations/supabase/client";
import React, { useEffect, useState, type ReactNode, type FormEvent } from "react";
import type { ClientSession, ClientUser } from "./session";

export type { ClientSession, ClientUser };

export function useSession() {
  const [session, setSession] = useState<ClientSession | null>(null);
  const [isPending, setIsPending] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      if (s?.user) {
        const u = s.user;
        const meta = (u.user_metadata || {}) as Record<string, any>;
        const email = u.email ?? "";
        setSession({
          user: {
            id: u.id,
            email,
            name: meta["full_name"] || meta["name"] || email,
            image: meta["avatar_url"] || meta["picture"] || null,
          },
          accessToken: s.access_token,
          session: {
            id: "session_1",
            userId: u.id,
            expiresAt: new Date(Date.now() + 86400000).toISOString(),
            access_token: s.access_token,
          },
        } as unknown as ClientSession);
      } else {
        setSession(null);
      }
      setIsPending(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, s) => {
      if (s?.user) {
        const u = s.user;
        const meta = (u.user_metadata || {}) as Record<string, any>;
        const email = u.email ?? "";
        setSession({
          user: {
            id: u.id,
            email,
            name: meta["full_name"] || meta["name"] || email,
            image: meta["avatar_url"] || meta["picture"] || null,
          },
          accessToken: s.access_token,
          session: {
            id: "session_1",
            userId: u.id,
            expiresAt: new Date(Date.now() + 86400000).toISOString(),
            access_token: s.access_token,
          },
        } as unknown as ClientSession);

        if (event === "SIGNED_IN") {
          try {
            // 4. Profile & Staff Invite Hook: Upsert profile row and convert pending staff invitation
            await supabase.from("profiles").upsert({
              user_id: u.id,
              display_name: meta["full_name"] || meta["name"] || email.split("@")[0],
              updated_at: new Date().toISOString(),
            }, { onConflict: "user_id" });

            if (email) {
              const { data: invite } = await supabase
                .from("invitations")
                .select("role")
                .eq("email", email.toLowerCase())
                .maybeSingle();

              if (invite && (invite.role === "staff" || invite.role === "admin")) {
                await supabase.from("user_roles").upsert({
                  user_id: u.id,
                  role: invite.role,
                }, { onConflict: "user_id,role" });
              }
            }
          } catch (err) {
            console.error("Failed to process profile upsert or staff invite conversion on SIGNED_IN", err);
          }
        }
      } else {
        setSession(null);
      }
      setIsPending(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return { data: session, isPending, error: null };
}

const dummySessionState = { id: "1", userId: "1", expiresAt: new Date(), token: "1" } as any;

export const authClient = {
  useSession,
  signIn: async () => ({ data: null, error: null } as any),
  signUp: async () => ({ data: null, error: null } as any),
  signOut: async () => ({ error: null }),
  getSession: async () => dummySessionState,
  refreshUser: async () => dummySessionState,
  requestAccessToken: async () => null,
  accessTokenProvider: () => ({ get: async () => null }),
  getAccountURL: () => "#",
  openAccount: () => ({} as any),
};

export function AuthSessionProvider({ client, session, children }: { client?: any; session?: ClientSession | null; children: ReactNode }) {
  return React.createElement(React.Fragment, null, children);
}

export function SignInButton({ callbackURL = "/account", client, children }: { callbackURL?: string; errorCallbackURL?: string; locale?: string; client?: any; onSignedIn?: () => void; onError?: (e: Error) => void; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "signup" | "magic">("signin");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const handleAuth = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    try {
      if (mode === "magic") {
        const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin + callbackURL } });
        if (error) throw error;
        setMsg("Check your email for the magic link!");
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setMsg("Account created! Check your email to confirm or sign in.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setOpen(false);
        window.location.href = callbackURL;
      }
    } catch (err: any) {
      setMsg(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return React.createElement(
    React.Fragment,
    null,
    React.createElement("span", { onClick: () => setOpen(true), className: "inline-block cursor-pointer" }, children),
    open && React.createElement(
      "div",
      { className: "fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" },
      React.createElement(
        "div",
        { className: "w-full max-w-md rounded-2xl bg-card p-6 shadow-xl border" },
        React.createElement("h2", { className: "text-xl font-bold" }, mode === "signup" ? "Create Account" : mode === "magic" ? "Sign in with Magic Link" : "Sign in to Dew Opticals"),
        React.createElement(
          "form",
          { onSubmit: handleAuth, className: "mt-4 space-y-4" },
          React.createElement(
            "div",
            null,
            React.createElement("label", { className: "text-sm font-medium" }, "Email address"),
            React.createElement("input", { type: "email", value: email, onChange: (e: any) => setEmail(e.target.value), required: true, placeholder: "name@example.com", className: "mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" })
          ),
          mode !== "magic" && React.createElement(
            "div",
            null,
            React.createElement("label", { className: "text-sm font-medium" }, "Password"),
            React.createElement("input", { type: "password", value: password, onChange: (e: any) => setPassword(e.target.value), required: true, placeholder: "••••••••", className: "mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" })
          ),
          msg && React.createElement("p", { className: "text-sm text-muted-foreground" }, msg),
          React.createElement(
            "div",
            { className: "flex gap-2 pt-2" },
            React.createElement("button", { type: "submit", disabled: loading, className: "inline-flex flex-1 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90" }, loading ? "Processing..." : mode === "signup" ? "Sign Up" : mode === "magic" ? "Send Magic Link" : "Sign In"),
            React.createElement("button", { type: "button", onClick: () => setOpen(false), className: "inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent" }, "Cancel")
          )
        ),
        React.createElement(
          "div",
          { className: "mt-4 flex justify-between text-xs text-muted-foreground" },
          React.createElement("button", { type: "button", onClick: () => setMode(mode === "signin" ? "signup" : "signin"), className: "underline" }, mode === "signin" ? "Need an account? Sign up" : "Have an account? Sign in"),
          mode !== "magic" && React.createElement("button", { type: "button", onClick: () => setMode("magic"), className: "underline" }, "Use Magic Link")
        )
      )
    )
  );
}

export function SignUpButton(props: Parameters<typeof SignInButton>[0]) {
  return React.createElement(SignInButton, props);
}

export function SignOutButton({ onSignedOut, children }: { callbackURL?: string; onSignedOut?: () => void; onError?: (e: Error) => void; client?: any; children: ReactNode }) {
  const handleSignOut = async () => {
    await supabase.auth.signOut();
    if (onSignedOut) onSignedOut();
    window.location.href = "/";
  };
  return React.createElement("span", { onClick: handleSignOut, className: "inline-block cursor-pointer" }, children);
}

export function ManageAccountButton({ children }: { locale?: string; onError?: (e: Error) => void; client?: any; children: ReactNode }) {
  return React.createElement("span", { className: "inline-block cursor-pointer" }, children);
}
