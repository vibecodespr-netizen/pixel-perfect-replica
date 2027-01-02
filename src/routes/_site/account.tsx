import { Link, createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { SignInControls } from "@/components/site/AuthButtons";
import { Field, FormMessage } from "@/components/site/Field";
import { PageHeader } from "@/components/site/SiteShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AccountPasswordCard } from "@/components/site/PasswordForms";
import { useAccount, useSessionUser } from "@/hooks/use-site";
import { formatDate, formatDateTime, formatKES, titleCase } from "@/lib/format";
import { updateProfile } from "@/lib/private.functions";

export const Route = createFileRoute("/_site/account")({
  head: () => ({
    meta: [
      { title: "My account | DEW OPTICALS" }, { name: "description", content: "Your DEW OPTICALS orders, appointments and prescription quotations." },
      { property: "og:title", content: "My account | DEW OPTICALS" }, { property: "og:description", content: "Your orders, appointments and prescription quotations." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
    ],
  }),
  component: Account,
});

function Empty({ children, action }: { children: ReactNode; action: ReactNode }) {
  return <div className="rounded-2xl border bg-card p-10 text-center"><p className="text-muted-foreground">{children}</p><div className="mt-5">{action}</div></div>;
}

function Account() {
  const { user, isPending } = useSessionUser();
  const account = useAccount();
  if (isPending) return <div className="container-page py-16"><Skeleton className="h-64 rounded-2xl" /></div>;
  if (!user) {
    return (
      <>
        <PageHeader eyebrow="Account" title="Sign in to your account" intro="See your orders, appointments and prescription quotations in one place." />
        <div className="container-page py-12"><SignInControls callbackURL="/account" size="lg" /></div>
      </>
    );
  }
  const data = account.data;
  return (
    <>
      <PageHeader eyebrow="Account" title={`Hello${user.name ? `, ${user.name.split(" ")[0]}` : ""}`} intro={user.email ?? undefined}>
        {data?.me.isStaff && <Button asChild className="mt-6 rounded-full px-6"><Link to="/admin">Open the admin area</Link></Button>}
      </PageHeader>
      <div className="container-page py-10">
        {account.isLoading ? <Skeleton className="h-64 rounded-2xl" />
          : account.isError || !data ? <p role="alert" className="rounded-2xl border bg-card p-8 text-center">We could not load your account. Please refresh the page.</p>
          : (
            <Tabs defaultValue="orders">
              <TabsList className="h-auto flex-wrap">
                <TabsTrigger value="orders">Orders ({data.orders.length})</TabsTrigger>
                <TabsTrigger value="appointments">Appointments ({data.appointments.length})</TabsTrigger>
                <TabsTrigger value="prescriptions">Quotations ({data.prescriptions.length})</TabsTrigger>
                <TabsTrigger value="details">My details</TabsTrigger>
                <TabsTrigger value="security">Password</TabsTrigger>
              </TabsList>
              <TabsContent value="orders" className="mt-6">
                {data.orders.length === 0 ? <Empty action={<Button asChild><Link to="/eyewear">Browse eyewear</Link></Button>}>You have not placed an order yet.</Empty> : (
                  <ul className="divide-y rounded-2xl border bg-card">
                    {data.orders.map((o) => (
                      <li key={o.order_number} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 p-5">
                        <div className="min-w-0"><p className="font-semibold">{o.order_number} <span className="font-normal text-muted-foreground">· {titleCase(o.status)}</span></p><p className="text-sm text-muted-foreground">{formatDate(o.created_at)} · {formatKES(o.total)} · {titleCase(o.fulfilment)}</p></div>
                        <Button asChild variant="outline" size="sm"><Link to="/order/$orderNumber" params={{ orderNumber: o.order_number }} search={{ token: o.access_token }}>View</Link></Button>
                      </li>
                    ))}
                  </ul>
                )}
              </TabsContent>
              <TabsContent value="appointments" className="mt-6">
                {data.appointments.length === 0 ? <Empty action={<Button asChild><Link to="/book">Book an appointment</Link></Button>}>You have no appointments yet.</Empty> : (
                  <ul className="divide-y rounded-2xl border bg-card">
                    {data.appointments.map((a) => (
                      <li key={a.reference} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 p-5">
                        <div className="min-w-0"><p className="font-semibold">{a.service_name} <span className="font-normal text-muted-foreground">· {titleCase(a.status)}</span></p><p className="text-sm text-muted-foreground">{formatDateTime(a.starts_at)} · {a.branch_name}</p></div>
                        <Button asChild variant="outline" size="sm"><Link to="/appointment/$reference" params={{ reference: a.reference }} search={{ token: a.manage_token }}>Manage</Link></Button>
                      </li>
                    ))}
                  </ul>
                )}
              </TabsContent>
              <TabsContent value="prescriptions" className="mt-6">
                {data.prescriptions.length === 0 ? <Empty action={<Button asChild><Link to="/prescription">Upload a prescription</Link></Button>}>You have not requested a quotation yet.</Empty> : (
                  <ul className="space-y-4">
                    {data.prescriptions.map((p) => (
                      <li key={p.reference} className="rounded-2xl border bg-card p-5">
                        <p className="font-semibold">{p.reference} <span className="font-normal text-muted-foreground">· {titleCase(p.status)} · {formatDate(p.created_at)}</span></p>
                        {p.lens_interest && <p className="mt-1 text-sm text-muted-foreground">Interested in: {p.lens_interest}</p>}
                        {p.quote_amount !== null && <p className="mt-3 text-lg font-semibold">Quotation: {formatKES(p.quote_amount)}</p>}
                        {p.staff_reply && <p className="mt-2 whitespace-pre-line text-sm">{p.staff_reply}</p>}
                        {p.status === "new" && <p className="mt-2 text-sm text-muted-foreground">Our team is reviewing your prescription.</p>}
                      </li>
                    ))}
                  </ul>
                )}
              </TabsContent>
              <TabsContent value="details" className="mt-6"><DetailsForm name={data.profile?.display_name ?? user.name ?? ""} phone={data.profile?.phone ?? ""} /></TabsContent>
              <TabsContent value="security" className="mt-6"><AccountPasswordCard email={user.email} /></TabsContent>
            </Tabs>
          )}
      </div>
    </>
  );
}

function DetailsForm({ name: initialName, phone: initialPhone }: { name: string; phone: string }) {
  const queryClient = useQueryClient();
  const save = useServerFn(updateProfile);
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone ? `0${initialPhone.slice(3)}` : "");
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  useEffect(() => { setName(initialName); }, [initialName]);
  const mutation = useMutation({
    mutationFn: () => save({ data: { display_name: name, phone } }),
    onSuccess: (r) => { setResult(r); void queryClient.invalidateQueries({ queryKey: ["account"] }); },
    onError: () => setResult({ ok: false, message: "We could not save your details." }),
  });
  const submit = (e: FormEvent) => { e.preventDefault(); mutation.mutate(); };
  return (
    <form onSubmit={submit} className="max-w-lg space-y-5 rounded-2xl border bg-card p-6">
      <p className="text-sm text-muted-foreground">These details prefill checkout and booking forms.</p>
      <Field id="acc-name" label="Name"><Input id="acc-name" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <Field id="acc-phone" label="Mobile number" hint="Kenyan number, e.g. 0712 345 678"><Input id="acc-phone" type="tel" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
      {result && <FormMessage ok={result.ok}>{result.message}</FormMessage>}
      <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? "Saving…" : "Save details"}</Button>
    </form>
  );
}
