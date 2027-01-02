import { supabase } from "@/integrations/supabase/client";
import React, { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { LogOut, Settings, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAccount, useSessionUser } from "@/hooks/use-site";

type AuthMode = "choose" | "code";

function message(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === "string" && err) return err;
  return "Something went wrong. Please try again.";
}

function safeNext(next: string | undefined): string {
  if (!next) return "/account";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/account";
}

export function SignInButton({
  callbackURL = "/account",
  children,
  onSignedIn,
  onError,
}: {
  callbackURL?: string;
  errorCallbackURL?: string;
  locale?: string;
  initialMode?: "signin" | "signup" | "magic" | "forgot";
  client?: unknown;
  onSignedIn?: () => void;
  onError?: (e: Error) => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AuthMode>("choose");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    if (!open) {
      setMode("choose");
      setCode("");
      setMsg(null);
      setIsError(false);
      setLoading(false);
      setGoogleLoading(false);
    }
  }, [open]);

  const next = safeNext(callbackURL);

  const sendCode = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    setIsError(false);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { shouldCreateUser: true },
      });
      if (error) throw error;
      setMode("code");
      setMsg("We sent a 6-digit code to your email. Enter it below to continue.");
    } catch (err) {
      const m = message(err);
      setIsError(true);
      setMsg(m);
      onError?.(err instanceof Error ? err : new Error(m));
    } finally {
      setLoading(false);
    }
  };

  const verifyCode = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    setIsError(false);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: code.trim(),
        type: "email",
      });
      if (error) throw error;
      setOpen(false);
      onSignedIn?.();
      window.location.assign(next);
    } catch (err) {
      const m = message(err);
      setIsError(true);
      setMsg(m);
      onError?.(err instanceof Error ? err : new Error(m));
    } finally {
      setLoading(false);
    }
  };

  const signInWithGoogle = async () => {
    setGoogleLoading(true);
    setMsg(null);
    setIsError(false);
    try {
      const redirectTo = new URL(next, window.location.origin).toString();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (error) throw error;
      // Browser will redirect to Google.
    } catch (err) {
      const m = message(err);
      setIsError(true);
      setMsg(m);
      onError?.(err instanceof Error ? err : new Error(m));
      setGoogleLoading(false);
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
              {mode === "code" ? "Enter your email code" : "Sign in to DEW OPTICALS"}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {mode === "code"
                ? `We sent a code to ${email.trim() || "your email"}. Enter it to sign in or create your account.`
                : "Choose how to continue. You can use an email code or Google. No password needed."}
            </DialogDescription>
          </DialogHeader>

          {mode === "choose" ? (
            <div className="mt-2 space-y-4">
              <Button type="button" variant="outline" className="w-full justify-center gap-2" onClick={signInWithGoogle} disabled={googleLoading || loading}>
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4"><path fill="#4285F4" d="M21.805 10.023h-9.79v3.955h5.627c-.243 1.304-.971 2.409-2.067 3.151v2.62h3.347c1.958-1.803 3.088-4.462 3.088-7.62 0-.735-.066-1.442-.205-2.106Z"/><path fill="#34A853" d="M12.015 22c2.79 0 5.129-.925 6.839-2.251l-3.347-2.62c-.926.62-2.111.988-3.492.988-2.686 0-4.96-1.814-5.771-4.252H2.784v2.704A9.997 9.997 0 0 0 12.015 22Z"/><path fill="#FBBC05" d="M6.244 13.865A6.01 6.01 0 0 1 5.93 12c0-.647.112-1.274.314-1.865V7.431H2.784A9.997 9.997 0 0 0 1.715 12c0 1.614.386 3.141 1.069 4.569l3.46-2.704Z"/><path fill="#EA4335" d="M12.015 5.958c1.517 0 2.878.521 3.949 1.545l2.963-2.963C17.139 2.848 14.8 2 12.015 2A9.997 9.997 0 0 0 2.784 7.431l3.46 2.704c.811-2.438 3.085-4.177 5.771-4.177Z"/></svg>
                {googleLoading ? "Connecting..." : "Continue with Google"}
              </Button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
                <div className="relative flex justify-center text-xs uppercase"><span className="bg-background px-2 text-muted-foreground">Or use email code</span></div>
              </div>

              <form onSubmit={sendCode} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="auth-email">Email address</Label>
                  <Input id="auth-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="name@example.com" autoComplete="email" />
                </div>
                {msg && (
                  <div role="alert" className={`rounded-xl p-3 text-sm ${isError ? "bg-destructive/10 text-destructive border border-destructive/30 font-medium" : "bg-muted text-foreground"}`}>
                    {msg}
                  </div>
                )}
                <Button type="submit" disabled={loading || googleLoading} className="w-full">
                  {loading ? "Sending code..." : "Send sign-in code"}
                </Button>
                <p className="text-right text-xs">
                  <a href="/reset-password" className="font-medium text-secondary underline-offset-2 hover:underline">Forgot password?</a>
                </p>
              </form>

              <p className="text-xs text-muted-foreground">We'll email you a one-time code. If you don't have an account yet, one will be created.</p>
            </div>
          ) : (
            <form onSubmit={verifyCode} className="mt-2 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="auth-code">6-digit code</Label>
                <Input id="auth-code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} required placeholder="123456" />
              </div>
              {msg && (
                <div role="alert" className={`rounded-xl p-3 text-sm ${isError ? "bg-destructive/10 text-destructive border border-destructive/30 font-medium" : "bg-muted text-foreground"}`}>
                  {msg}
                </div>
              )}
              <div className="flex flex-col gap-2">
                <Button type="submit" disabled={loading} className="w-full">{loading ? "Verifying..." : "Verify and continue"}</Button>
                <Button type="button" variant="ghost" className="w-full" disabled={loading} onClick={() => { setMode("choose"); setCode(""); setMsg(null); setIsError(false); }}>
                  Use a different email
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

export function SignUpButton(props: Parameters<typeof SignInButton>[0]) {
  return <SignInButton {...props} />;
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
        <DropdownMenuItem asChild>
          <Link to="/account" className="flex items-center gap-2"><Settings className="size-4" /> Manage account</Link>
        </DropdownMenuItem>
        <SignOutButton callbackURL="/" onSignedOut={() => { void router.invalidate(); }} onError={(e) => setError(e.message)}>
          <button type="button" className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"><LogOut className="size-4" /> Sign out</button>
        </SignOutButton>
        {error && <p role="alert" className="px-2 py-1.5 text-xs text-destructive">{error}</p>}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function SignOutButton({ onSignedOut, children }: { callbackURL?: string; onSignedOut?: () => void; onError?: (e: Error) => void; client?: unknown; children: ReactNode }) {
  const handleSignOut = async () => {
    // Clear SSR auth cookie mirror; Supabase localStorage is cleared by signOut().
    if (typeof document !== "undefined") document.cookie = "sb-dew-auth-token=; Path=/; SameSite=Lax; Max-Age=0";
    await supabase.auth.signOut();
    if (onSignedOut) onSignedOut();
    window.location.href = "/";
  };
  return <span onClick={handleSignOut} className="inline-block cursor-pointer">{children}</span>;
}

export function ManageAccountButton({ children }: { locale?: string; onError?: (e: Error) => void; client?: unknown; children: ReactNode }) {
  return <span className="inline-block cursor-pointer">{children}</span>;
}
