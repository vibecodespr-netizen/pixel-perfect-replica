import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";

export function Field({ id, label, hint, error, children, optional }: { id: string; label: string; hint?: string | undefined; error?: string | null | undefined; children: ReactNode; optional?: boolean | undefined }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-sm font-medium">{label}{optional && <span className="font-normal text-muted-foreground"> (optional)</span>}</Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

export function FormMessage({ ok, children }: { ok?: boolean | undefined; children: ReactNode }) {
  return <p role={ok ? "status" : "alert"} className={ok ? "rounded-xl border border-success/40 bg-card p-4 text-sm" : "rounded-xl border border-destructive/40 bg-card p-4 text-sm text-destructive"}>{children}</p>;
}

export function RouteError({ title = "This page didn't load", children }: { title?: string | undefined; children?: ReactNode | undefined }) {
  return (
    <div className="container-page py-24 text-center">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mx-auto mt-3 max-w-md text-muted-foreground">Please refresh the page or try again in a moment.</p>
      {children}
    </div>
  );
}
