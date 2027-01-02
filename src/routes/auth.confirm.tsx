import { createFileRoute, redirect } from "@tanstack/react-router";
import { compact } from "@/lib/search";

/** Supabase's hosted email templates can link to /auth/confirm?token_hash=...&type=...
 * The browser-side recovery flow lives on /reset-password, so forward every
 * parameter (and any hash) there without consuming the token twice. */
export const Route = createFileRoute("/auth/confirm")({
  beforeLoad: ({ location }) => {
    const s = (location.search ?? {}) as Record<string, unknown>;
    const pick = (key: string): string | undefined => (typeof s[key] === "string" ? (s[key] as string) : undefined);
    throw redirect({
      to: "/reset-password",
      search: compact({ code: pick("code"), token_hash: pick("token_hash"), type: pick("type"), next: pick("next") }),
      hash: location.hash,
    });
  },
  component: ConfirmForward,
});

function ConfirmForward() {
  return (
    <div className="grid min-h-screen place-items-center px-4 text-center">
      <p className="text-sm text-muted-foreground">Continuing to DEW OPTICALS…</p>
    </div>
  );
}
