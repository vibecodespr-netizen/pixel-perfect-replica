import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Logo } from "@/components/site/Logo";
import { ResetRequestForm, SetPasswordForm } from "@/components/site/PasswordForms";
import { supabase } from "@/integrations/supabase/client";
import { compact, str } from "@/lib/search";

export const Route = createFileRoute("/_site/reset-password")({
  validateSearch: (s: Record<string, unknown>) =>
    compact({ code: str(s, "code", 200), token_hash: str(s, "token_hash", 300), type: str(s, "type", 30), next: str(s, "next", 200) }),
  head: () => ({
    meta: [
      { title: "Reset password | DEW OPTICALS" },
      { name: "description", content: "Set a new password for your DEW OPTICALS account." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPassword,
});

type Stage = "checking" | "request" | "set";

function ResetPassword() {
  const search = Route.useSearch();
  const [stage, setStage] = useState<Stage>("checking");
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const recoveryListener = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" && active) setStage("set");
    });

    void (async () => {
      try {
        // Supabase's PKCE client exchanges ?code= itself during initialization;
        // token_hash recovery links are verified explicitly here.
        if (search.token_hash && search.type === "recovery") {
          const { error } = await supabase.auth.verifyOtp({ token_hash: search.token_hash, type: "recovery" });
          if (error && active) {
            setNotice("This reset link is invalid or has expired. Request a new one below.");
          }
        }
        const { data } = await supabase.auth.getSession();
        if (!active) return;
        setStage(data.session ? "set" : "request");
      } catch {
        if (active) {
          setNotice("We could not verify that reset link. Request a new one below.");
          setStage("request");
        }
      }
    })();

    return () => {
      active = false;
      recoveryListener.data.subscription.unsubscribe();
    };
    // Only run once on mount; the recovery link parameters are fixed for the page load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="container-page grid min-h-[70vh] place-items-center py-16">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center"><Logo /></div>
        {stage === "checking" && (
          <div className="rounded-[2rem] border bg-card p-10 text-center text-muted-foreground">
            <div className="mx-auto size-8 animate-spin rounded-full border-2 border-muted border-t-secondary" aria-hidden />
            <p className="mt-4 text-sm">Preparing your secure reset…</p>
          </div>
        )}
        {stage === "request" && (
          <div className="space-y-5">
            {notice && <p role="alert" className="rounded-xl border border-destructive/40 bg-card p-4 text-sm text-destructive">{notice}</p>}
            <ResetRequestForm />
            <p className="text-center text-sm text-muted-foreground">
              Remembered it? <a href="/sign-in" className="font-medium text-secondary underline-offset-2 hover:underline">Back to sign in</a>
            </p>
          </div>
        )}
        {stage === "set" && (
          <div className="space-y-5">
            <SetPasswordForm />
            <div className="flex justify-center gap-4 text-sm">
              <a href="/account" className="font-medium text-secondary underline-offset-2 hover:underline">Go to my account</a>
              <a href="/sign-in" className="text-muted-foreground underline-offset-2 hover:underline">Sign in instead</a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
