import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Clock, MapPin } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Field, FormMessage } from "@/components/site/Field";
import { PageHeader } from "@/components/site/SiteShell";
import { SlotPicker } from "@/components/site/SlotPicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { useAccount, useSite } from "@/hooks/use-site";
import { formatKES, normalizeKenyanPhone } from "@/lib/format";
import { createAppointment } from "@/lib/public.functions";
import { compact, str } from "@/lib/search";

export const Route = createFileRoute("/_site/book")({
  validateSearch: (s: Record<string, unknown>) => compact({ service: str(s, "service"), branch: str(s, "branch") }),
  head: () => ({
    meta: [
      { title: "Book an Eye Examination in Nairobi or Thika | DEW OPTICALS" },
      { name: "description", content: "Book an eye examination, contact lens fitting or frame styling at DEW OPTICALS. Choose your branch, service and time online." },
      { property: "og:title", content: "Book an appointment | DEW OPTICALS" },
      { property: "og:description", content: "Choose your branch, service and time online in under two minutes." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Book,
});

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 border-t py-8 first:border-t-0 first:pt-0 md:grid-cols-[14rem_minmax(0,1fr)]">
      <h2 className="flex items-start gap-3 text-lg font-semibold"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-sm text-primary-foreground">{n}</span>{title}</h2>
      <div>{children}</div>
    </section>
  );
}

function Book() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { branches, services, settings } = useSite();
  const account = useAccount();
  const book = useServerFn(createAppointment);
  const [branchId, setBranchId] = useState(branches.find((b) => b.slug === search.branch)?.id ?? (branches.length === 1 ? (branches[0]?.id ?? "") : ""));
  const [serviceId, setServiceId] = useState(services.find((s) => s.slug === search.service)?.id ?? "");
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);

  const selectedBranch = branches.find((b) => b.id === branchId);
  const hoursUnconfirmed = !!selectedBranch && !selectedBranch.hours_confirmed;

  const profile = account.data?.profile;
  useEffect(() => {
    if (!profile) return;
    setName((v) => v || (profile.display_name?.includes("@") ? "" : (profile.display_name ?? "")));
    setEmail((v) => v || (profile.email ?? ""));
    setPhone((v) => v || (profile.phone ? `0${profile.phone.slice(3)}` : ""));
  }, [profile]);

  const mutation = useMutation({
    mutationFn: () => book({ data: { branch_id: branchId, service_id: serviceId, date: date ?? "", time: time ?? "", customer_name: name, phone, email: email || undefined, notes: notes || undefined } }),
    onSuccess: (r) => {
      void queryClient.invalidateQueries({ queryKey: ["slots"] });
      if (!r.ok) { setFailure(r.message); setTime(null); return; }
      void queryClient.invalidateQueries({ queryKey: ["account"] });
      void navigate({ to: "/appointment/$reference", params: { reference: r.reference }, search: { token: r.token, new: true } });
    },
    onError: () => setFailure("Please check your details and try again."),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!branchId) next["branch"] = "Choose a branch.";
    if (hoursUnconfirmed) next["time"] = "Online booking is not open for this branch yet.";
    if (!serviceId) next["service"] = "Choose a service.";
    if (!hoursUnconfirmed && (!date || !time)) next["time"] = "Choose a date and time.";
    if (name.trim().length < 2) next["name"] = "Enter your full name.";
    if (!normalizeKenyanPhone(phone)) next["phone"] = "Enter a Kenyan mobile number, for example 0712 345 678.";
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next["email"] = "Enter a valid email address.";
    setErrors(next);
    setFailure(null);
    if (Object.keys(next).length === 0) mutation.mutate();
  };

  return (
    <>
      <PageHeader eyebrow="Appointments" title="Book an appointment" intro="Choose a branch, a service and a time that suits you. You can reschedule or cancel online." />
      <form onSubmit={submit} noValidate className="container-page max-w-5xl py-10">
        <Step n={1} title="Branch">
          <RadioGroup value={branchId} onValueChange={(v) => { setBranchId(v); setDate(null); setTime(null); }} className="grid gap-3 sm:grid-cols-2">
            {branches.map((b) => (
              <Label key={b.id} htmlFor={`br-${b.id}`} className="flex cursor-pointer items-start gap-3 rounded-2xl border bg-card p-4 has-[:checked]:border-secondary has-[:checked]:ring-1 has-[:checked]:ring-secondary">
                <RadioGroupItem id={`br-${b.id}`} value={b.id} className="mt-0.5" />
                <span><span className="block font-semibold">{b.name}</span><span className="mt-1 flex items-center gap-1 text-sm font-normal text-muted-foreground"><MapPin className="size-3.5" /> {b.address ?? b.town}</span></span>
              </Label>
            ))}
          </RadioGroup>
          {errors["branch"] && <p role="alert" className="mt-2 text-sm text-destructive">{errors["branch"]}</p>}
        </Step>
        <Step n={2} title="Service">
          <RadioGroup value={serviceId} onValueChange={(v) => { setServiceId(v); setTime(null); }} className="grid gap-3">
            {services.map((s) => (
              <Label key={s.id} htmlFor={`sv-${s.id}`} className="flex cursor-pointer items-start gap-3 rounded-2xl border bg-card p-4 has-[:checked]:border-secondary has-[:checked]:ring-1 has-[:checked]:ring-secondary">
                <RadioGroupItem id={`sv-${s.id}`} value={s.id} className="mt-0.5" />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center justify-between gap-2 font-semibold">{s.name}<span className="flex items-center gap-1 text-sm font-normal text-muted-foreground"><Clock className="size-3.5" /> {s.duration_minutes} min{s.price_kes !== null ? ` · ${formatKES(s.price_kes)}` : ""}</span></span>
                  {s.description && <span className="mt-1 block text-sm font-normal text-muted-foreground">{s.description}</span>}
                </span>
              </Label>
            ))}
          </RadioGroup>
          {errors["service"] && <p role="alert" className="mt-2 text-sm text-destructive">{errors["service"]}</p>}
        </Step>
        <Step n={3} title="Date & time">
          {hoursUnconfirmed ? <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">Online appointment times for {selectedBranch?.name} will appear once the branch&apos;s opening hours are confirmed. Please call or WhatsApp us to book.</p>
            : branchId && serviceId ? <SlotPicker branchId={branchId} serviceId={serviceId} date={date} time={time} onChange={(d, t) => { setDate(d); setTime(t); }} /> : <p className="text-sm text-muted-foreground">Choose a branch and a service first.</p>}
          {errors["time"] && <p role="alert" className="mt-2 text-sm text-destructive">{errors["time"]}</p>}
        </Step>
        <Step n={4} title="Your details">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="bk-name" label="Full name" error={errors["name"]}><Input id="bk-name" autoComplete="name" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field id="bk-phone" label="Mobile number" hint="Kenyan number, e.g. 0712 345 678" error={errors["phone"]}><Input id="bk-phone" type="tel" autoComplete="tel" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
            <Field id="bk-email" label="Email" optional error={errors["email"]}><Input id="bk-email" type="email" autoComplete="email" maxLength={255} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
            <div className="sm:col-span-2"><Field id="bk-notes" label="Anything we should know?" optional><Textarea id="bk-notes" rows={3} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field></div>
          </div>
          {failure && <div className="mt-5"><FormMessage>{failure}</FormMessage></div>}
          <Button type="submit" size="lg" className="mt-6 h-12 rounded-full px-8" disabled={mutation.isPending || hoursUnconfirmed}>{mutation.isPending ? "Booking…" : "Confirm booking"}</Button>
          <p className="mt-3 text-sm text-muted-foreground">You can reschedule or cancel online up to {settings.appointment_cutoff_hours} hours before your visit.</p>
        </Step>
      </form>
    </>
  );
}
