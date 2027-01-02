import { useState, type FormEvent } from "react";
import { CheckCircle2, KeyRound, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { passwordProblems } from "@/lib/password";

function errorMessage(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  return "Something went wrong. Please try again.";
}

/** Sends a password reset/recovery email. The link returns to /reset-password. */
export function ResetRequestForm({ defaultEmail = "", compact = false }: { defaultEmail?: string; compact?: boolean }) {
  const [email, setEmail] = useState(defaultEmail);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      const redirectTo = `${window.location.origin}/reset-password`;
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
      if (resetError) throw resetError;
      setSent(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPending(false);
    }
  };

  if (sent) {
    return (
      <div className="rounded-2xl border border-success/40 bg-card p-6 text-sm">
        <p className="flex items-center gap-2 font-semibold text-foreground"><CheckCircle2 className="size-5 text-success" /> Check your email</p>
        <p className="mt-2 text-muted-foreground">If an account exists for <strong>{email.trim()}</strong>, we sent a password reset link. It expires after a short time.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className={compact ? "space-y-4" : "space-y-5 rounded-2xl border bg-card p-6"}>
      {!compact && (
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold"><Mail className="size-5 text-secondary" /> Reset your password</h2>
          <p className="mt-1 text-sm text-muted-foreground">Enter the email on your account and we will send a reset link.</p>
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="reset-email">Email address</Label>
        <Input id="reset-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
      </div>
      {error && <p role="alert" className="rounded-xl border border-destructive/40 p-3 text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={pending} className="w-full sm:w-auto">{pending ? "Sending…" : "Send reset link"}</Button>
    </form>
  );
}

/** Sets a new password for the currently active (recovery or signed-in) session. */
export function SetPasswordForm({ title = "Choose a new password", onDone }: { title?: string; onDone?: () => void }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const problems = passwordProblems(password, confirm);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (problems.length > 0) {
      setError(problems[0] ?? "Check the password fields.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setDone(true);
      onDone?.();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPending(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-2xl border border-success/40 bg-card p-6 text-sm">
        <p className="flex items-center gap-2 font-semibold"><CheckCircle2 className="size-5 text-success" /> Password updated</p>
        <p className="mt-2 text-muted-foreground">Your new password is active. You can close this page and continue using DEW OPTICALS.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5 rounded-2xl border bg-card p-6">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-bold"><KeyRound className="size-5 text-secondary" /> {title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">Use at least 8 characters with a letter and a number.</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="new-password">New password</Label>
        <Input id="new-password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirm-password">Confirm new password</Label>
        <Input id="confirm-password" type="password" autoComplete="new-password" required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </div>
      {error && <p role="alert" className="rounded-xl border border-destructive/40 p-3 text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={pending || problems.length > 0} className="w-full sm:w-auto">{pending ? "Saving…" : "Update password"}</Button>
    </form>
  );
}

/** Password management card for the signed-in account page. */
export function AccountPasswordCard({ email }: { email?: string | null }) {
  const [showReset, setShowReset] = useState(false);
  return (
    <div className="max-w-lg space-y-5 rounded-2xl border bg-card p-6">
      <div>
        <h2 className="text-lg font-bold">Password &amp; sign-in</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          You normally sign in with an email code or Google. You can also set a password for {email ? <strong>{email}</strong> : "your account"} here.
        </p>
      </div>
      <SetPasswordForm title="Set or change password" />
      <div className="border-t pt-4">
        {showReset ? <ResetRequestForm compact defaultEmail={email ?? ""} /> : (
          <button type="button" className="text-sm font-medium text-secondary underline-offset-2 hover:underline" onClick={() => setShowReset(true)}>
            Forgot your current password? Email a reset link
          </button>
        )}
      </div>
    </div>
  );
}
