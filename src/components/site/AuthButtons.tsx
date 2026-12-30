import { supabase } from "@/integrations/supabase/client";
import React, { useEffect, useState, type ReactNode, type FormEvent } from "react";
import type { ClientSession, ClientUser } from "@/integrations/auth/session";
import { Link, useRouter } from "@tanstack/react-router";
import { LogOut, Settings, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAccount, useSessionUser } from "@/hooks/use-site";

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

export function SignInButton({ callbackURL = "/account", initialMode = "signin", children }: { callbackURL?: string; errorCallbackURL?: string; locale?: string; initialMode?: "signin" | "signup" | "magic" | "forgot"; client?: any; onSignedIn?: () => void; onError?: (e: Error) => void; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "signup" | "magic" | "forgot">(initialMode);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  const handleAuth = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    setIsError(false);
    try {
      if (mode === "magic") {
        const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin + callbackURL } });
        if (error) throw error;
        setMsg("Check your email for the magic link!");
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setMsg("Account created! Check your email to confirm or sign in.");
      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + callbackURL });
        if (error) throw error;
        setMsg("Password reset instructions sent to your email.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setOpen(false);
        window.location.href = callbackURL;
      }
    } catch (err: any) {
      setIsError(true);
      setMsg(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <span onClick={() => setOpen(true)} className="inline-block cursor-pointer">
        {children}
      </span>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="fixed left-[50%] top-[50%] z-50 w-full max-w-md translate-x-[-50%] translate-y-[-50%] rounded-2xl bg-background p-6 shadow-xl border sm:rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">
              {mode === "signup" ? "Create your account" : mode === "magic" ? "Sign in with Magic Link" : mode === "forgot" ? "Reset your password" : "Sign in to DEW OPTICALS"}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {mode === "signup"
                ? "Enter your email and create a password to set up your account."
                : mode === "magic"
                ? "We'll email you a secure link to sign in instantly without a password."
                : mode === "forgot"
                ? "Enter your email address and we'll send you a password reset link."
                : "Sign in with your email and password, or use a magic link."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAuth} className="mt-2 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="auth-email">Email address</Label>
              <Input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="name@example.com"
              />
            </div>

            {mode !== "magic" && mode !== "forgot" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="auth-password">Password</Label>
                  <button
                    type="button"
                    onClick={() => { setMode("forgot"); setMsg(null); setIsError(false); }}
                    className="text-xs text-muted-foreground hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <Input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                />
              </div>
            )}

            {msg && (
              <div role="alert" className={`rounded-xl p-3 text-sm ${isError ? "bg-destructive/10 text-destructive border border-destructive/30 font-medium" : "bg-muted text-foreground"}`}>
                {msg}
              </div>
            )}

            <div className="flex flex-col gap-2 pt-2">
              <Button type="submit" disabled={loading} className="w-full">
                {loading ? "Processing..." : mode === "signup" ? "Create Account" : mode === "magic" ? "Send Magic Link" : mode === "forgot" ? "Send Reset Link" : "Sign In"}
              </Button>
            </div>
          </form>

          <div className="mt-4 flex flex-col gap-2 text-center text-xs text-muted-foreground sm:flex-row sm:justify-between">
            {mode === "signin" && (
              <>
                <button type="button" onClick={() => { setMode("signup"); setMsg(null); setIsError(false); }} className="hover:underline">
                  Don't have an account? <span className="font-semibold text-foreground">Sign up</span>
                </button>
                <button type="button" onClick={() => { setMode("magic"); setMsg(null); setIsError(false); }} className="hover:underline">
                  Use Magic Link instead
                </button>
              </>
            )}
            {mode === "signup" && (
              <button type="button" onClick={() => { setMode("signin"); setMsg(null); setIsError(false); }} className="w-full hover:underline">
                Already have an account? <span className="font-semibold text-foreground">Sign in</span>
              </button>
            )}
            {(mode === "magic" || mode === "forgot") && (
              <button type="button" onClick={() => { setMode("signin"); setMsg(null); setIsError(false); }} className="w-full hover:underline">
                Back to password sign in
              </button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function SignUpButton(props: Parameters<typeof SignInButton>[0]) {
  return <SignInButton {...props} initialMode="signup" />;
}

export function SignInControls({ callbackURL = "/account", size = "default" }: { callbackURL?: string | undefined; size?: "default" | "lg" | undefined }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const done = () => { void router.invalidate(); };
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <SignInButton callbackURL={callbackURL} errorCallbackURL="/sign-in" locale="en" onSignedIn={done} onError={(e) => setError(e.message)}>
          <Button size={size}>Sign in</Button>
        </SignInButton>
        <SignUpButton callbackURL={callbackURL} errorCallbackURL="/sign-in" locale="en" onSignedIn={done} onError={(e) => setError(e.message)}>
          <Button size={size} variant="outline">Create account</Button>
        </SignUpButton>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    </div>
  );
}

export function AccountMenu() {
  const router = useRouter();
  const { user } = useSessionUser();
  const account = useAccount();
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return (
      <SignInButton callbackURL="/account" errorCallbackURL="/sign-in" locale="en" onSignedIn={() => { void router.invalidate(); }}>
        <Button variant="ghost" size="icon" aria-label="Sign in"><User className="size-5" /></Button>
      </SignInButton>
    );
  }
  const label = user.name ?? user.email ?? "Your account";
  let avatar: ReactNode = <User className="size-5" />;
  if (user.image) avatar = <img src={user.image} alt="" className="size-7 rounded-full object-cover" />;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Account menu for ${label}`}>{avatar}</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="truncate">
          {label}
          {user.name && user.email && <span className="block truncate text-xs font-normal text-muted-foreground">{user.email}</span>}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link to="/account">My account & orders</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link to="/wishlist">Wishlist</Link></DropdownMenuItem>
        {account.data?.me.isStaff && <DropdownMenuItem asChild><Link to="/admin">Admin area</Link></DropdownMenuItem>}
        <DropdownMenuSeparator />
        <ManageAccountButton locale="en" onError={(e) => setError(e.message)}>
          <button type="button" className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"><Settings className="size-4" /> Manage sign-in details</button>
        </ManageAccountButton>
        <SignOutButton callbackURL="/" onSignedOut={() => { void router.invalidate(); }} onError={(e) => setError(e.message)}>
          <button type="button" className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"><LogOut className="size-4" /> Sign out</button>
        </SignOutButton>
        {error && <p role="alert" className="px-2 py-1.5 text-xs text-destructive">{error}</p>}
      </DropdownMenuContent>
    </DropdownMenu>
  );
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
