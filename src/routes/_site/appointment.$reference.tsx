import { Link, createFileRoute, notFound, useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CalendarCheck, CircleCheckBig } from "lucide-react";
import { useState } from "react";
import { FormMessage, RouteError } from "@/components/site/Field";
import { SlotPicker } from "@/components/site/SlotPicker";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useSite } from "@/hooks/use-site";
import { formatDateTime, titleCase } from "@/lib/format";
import { cancelAppointmentFn, getAppointment, moveAppointment } from "@/lib/public.functions";
import { compact, flag, str } from "@/lib/search";
import { safePublicQuery } from "@/lib/site-fallback";

export const Route = createFileRoute("/_site/appointment/$reference")({
  validateSearch: (s: Record<string, unknown>) => compact({ token: str(s, "token"), new: flag(s, "new") }),
  loaderDeps: ({ search }) => ({ token: search.token }),
  loader: async ({ params, deps }) => {
    const appointment = deps.token
      ? await safePublicQuery(() => getAppointment({ data: { reference: params.reference, token: deps.token } }), null)
      : null;
    if (!appointment) throw notFound();
    return appointment;
  },
  head: () => ({
    meta: [
      { title: "Your appointment | DEW OPTICALS" }, { name: "description", content: "View, reschedule or cancel your DEW OPTICALS appointment." },
      { property: "og:title", content: "Your appointment | DEW OPTICALS" }, { property: "og:description", content: "View, reschedule or cancel your appointment." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
    ],
  }),
  errorComponent: () => <RouteError />,
  notFoundComponent: () => (
    <RouteError title="We couldn't find that appointment"><Button asChild className="mt-6"><Link to="/book">Book an appointment</Link></Button></RouteError>
  ),
  component: AppointmentPage,
});

function AppointmentPage() {
  const a = Route.useLoaderData();
  const search = Route.useSearch();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { settings } = useSite();
  const move = useServerFn(moveAppointment);
  const cancel = useServerFn(cancelAppointmentFn);
  const [moving, setMoving] = useState(false);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const token = search.token ?? "";
  const done = (r: { ok: boolean; message: string }) => {
    setResult(r);
    if (r.ok) { setMoving(false); setDate(null); setTime(null); }
    void queryClient.invalidateQueries({ queryKey: ["slots"] });
    void queryClient.invalidateQueries({ queryKey: ["account"] });
    void router.invalidate();
  };
  const fail = () => setResult({ ok: false, message: "Something went wrong. Please try again." });
  const moveMutation = useMutation({ mutationFn: () => move({ data: { reference: a.reference, token, date: date ?? "", time: time ?? "" } }), onSuccess: done, onError: fail });
  const cancelMutation = useMutation({ mutationFn: () => cancel({ data: { reference: a.reference, token } }), onSuccess: done, onError: fail });
  const active = a.status === "booked" || a.status === "confirmed";

  return (
    <div className="container-page max-w-3xl py-12">
      {search.new && active && (
        <div className="mb-8 flex items-start gap-4 rounded-2xl border border-success/40 bg-card p-6">
          <CircleCheckBig className="mt-0.5 size-7 shrink-0 text-success" />
          <div><h2 className="text-lg font-semibold">You're booked</h2><p className="mt-1 text-sm text-muted-foreground">Save this page's address to manage your appointment later.</p></div>
        </div>
      )}
      <p className="eyebrow">Appointment {a.reference}</p>
      <h1 className="mt-2 text-3xl font-bold md:text-4xl">{a.service_name}</h1>
      <div className="mt-8 rounded-2xl border bg-card p-6">
        <dl className="grid gap-5 sm:grid-cols-2">
          <div><dt className="text-sm text-muted-foreground">When</dt><dd className="mt-1 flex items-center gap-2 text-lg font-semibold"><CalendarCheck className="size-5 text-secondary" /> {formatDateTime(a.starts_at)}</dd></div>
          <div><dt className="text-sm text-muted-foreground">Where</dt><dd className="mt-1 text-lg font-semibold">{a.branch_name}</dd></div>
          <div><dt className="text-sm text-muted-foreground">Name</dt><dd className="mt-1 font-medium">{a.customer_name}</dd></div>
          <div><dt className="text-sm text-muted-foreground">Status</dt><dd className={`mt-1 font-medium ${a.status === "cancelled" ? "text-destructive" : ""}`}>{titleCase(a.status)}</dd></div>
        </dl>
      </div>
      {result && <div className="mt-6"><FormMessage ok={result.ok}>{result.message}</FormMessage></div>}

      {active && a.can_modify && !moving && (
        <div className="mt-6 flex flex-wrap gap-3">
          <Button size="lg" className="rounded-full px-7" onClick={() => { setMoving(true); setResult(null); }}>Reschedule</Button>
          <AlertDialog>
            <AlertDialogTrigger asChild><Button size="lg" variant="outline" className="rounded-full px-7">Cancel appointment</Button></AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader><AlertDialogTitle>Cancel this appointment?</AlertDialogTitle><AlertDialogDescription>Your time on {formatDateTime(a.starts_at)} will be released for someone else.</AlertDialogDescription></AlertDialogHeader>
              <AlertDialogFooter><AlertDialogCancel>Keep it</AlertDialogCancel><AlertDialogAction onClick={() => cancelMutation.mutate()}>Yes, cancel</AlertDialogAction></AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}
      {active && !a.can_modify && <p className="mt-6 rounded-xl border bg-card p-4 text-sm">Online changes close {settings.appointment_cutoff_hours} hours before the visit. Please call or WhatsApp us if you need to change this appointment.</p>}
      {!active && <Button asChild size="lg" className="mt-6 rounded-full px-7"><Link to="/book">Book a new appointment</Link></Button>}

      {moving && (
        <section className="mt-8 rounded-2xl border bg-card p-6">
          <h2 className="text-lg font-semibold">Choose a new time</h2>
          <div className="mt-4"><SlotPicker branchId={a.branch_id} serviceId={a.service_id} excludeRef={a.reference} date={date} time={time} onChange={(d, t) => { setDate(d); setTime(t); }} /></div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button disabled={!date || !time || moveMutation.isPending} onClick={() => moveMutation.mutate()}>{moveMutation.isPending ? "Saving…" : "Confirm new time"}</Button>
            <Button variant="ghost" onClick={() => setMoving(false)}>Keep current time</Button>
          </div>
        </section>
      )}
    </div>
  );
}
