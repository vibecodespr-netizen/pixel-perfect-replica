import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Field, FormMessage } from "@/components/site/Field";
import { PageHeader } from "@/components/site/SiteShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useSite } from "@/hooks/use-site";
import { displayPhone, whatsappLink } from "@/lib/format";
import { sendContact } from "@/lib/public.functions";

export const Route = createFileRoute("/_site/contact")({
  head: () => ({
    meta: [
      { title: "Contact DEW OPTICALS — Nairobi & Thika" },
      { name: "description", content: "Call, WhatsApp or message DEW OPTICALS. We answer questions about eyewear, lenses, appointments and orders." },
      { property: "og:title", content: "Contact DEW OPTICALS" },
      { property: "og:description", content: "Call, WhatsApp or message us about eyewear, lenses, appointments and orders." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Contact,
});

function Contact() {
  const { settings } = useSite();
  const send = useServerFn(sendContact);
  const [form, setForm] = useState({ name: "", phone: "", email: "", subject: "", message: "", trap: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const mutation = useMutation({
    mutationFn: () => send({ data: form }),
    onSuccess: (r) => { setResult(r); if (r.ok) setForm({ name: "", phone: "", email: "", subject: "", message: "", trap: "" }); },
    onError: () => setResult({ ok: false, message: "We could not send your message. Check the form and try again." }),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next["name"] = "Enter your name.";
    if (!form.phone.trim() && !form.email.trim()) next["phone"] = "Add a phone number or an email so we can reply.";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next["email"] = "Enter a valid email address.";
    if (form.message.trim().length < 5) next["message"] = "Write a short message.";
    setErrors(next);
    setResult(null);
    if (Object.keys(next).length === 0) mutation.mutate();
  };
  const wa = whatsappLink(settings.whatsapp, "Hello DEW OPTICALS, I have a question.");
  return (
    <>
      <PageHeader eyebrow="Contact" title="We're here to help" intro="Questions about frames, lenses, an order or an appointment? Reach us the way that suits you." />
      <div className="container-page grid gap-10 py-12 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <ul className="space-y-4">
          {wa && <li><a href={wa} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 rounded-2xl border bg-card p-5 hover:border-secondary"><MessageCircle className="size-6 text-secondary" /><span><span className="block font-semibold">WhatsApp</span><span className="text-sm text-muted-foreground">Chat with our team</span></span></a></li>}
          {settings.phone && <li><a href={`tel:${settings.phone}`} className="flex items-center gap-4 rounded-2xl border bg-card p-5 hover:border-secondary"><Phone className="size-6 text-secondary" /><span><span className="block font-semibold">Call us</span><span className="text-sm text-muted-foreground">{displayPhone(settings.phone)}</span></span></a></li>}
          {settings.email && <li><a href={`mailto:${settings.email}`} className="flex items-center gap-4 rounded-2xl border bg-card p-5 hover:border-secondary"><Mail className="size-6 text-secondary" /><span className="min-w-0"><span className="block font-semibold">Email</span><span className="block truncate text-sm text-muted-foreground">{settings.email}</span></span></a></li>}
        </ul>
        <form onSubmit={submit} noValidate className="space-y-5 rounded-2xl border bg-card p-6 md:p-8">
          <h2 className="text-xl font-semibold">Send a message</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="c-name" label="Name" error={errors["name"]}><Input id="c-name" autoComplete="name" maxLength={100} value={form.name} onChange={set("name")} /></Field>
            <Field id="c-phone" label="Phone" error={errors["phone"]}><Input id="c-phone" type="tel" autoComplete="tel" maxLength={20} value={form.phone} onChange={set("phone")} /></Field>
            <Field id="c-email" label="Email" optional error={errors["email"]}><Input id="c-email" type="email" autoComplete="email" maxLength={255} value={form.email} onChange={set("email")} /></Field>
            <Field id="c-subject" label="Subject" optional><Input id="c-subject" maxLength={150} value={form.subject} onChange={set("subject")} /></Field>
          </div>
          <Field id="c-message" label="Message" error={errors["message"]}><Textarea id="c-message" rows={5} maxLength={2000} value={form.message} onChange={set("message")} /></Field>
          <div aria-hidden className="hidden"><label>Leave this empty<input tabIndex={-1} autoComplete="off" value={form.trap} onChange={set("trap")} /></label></div>
          {result && <FormMessage ok={result.ok}>{result.message}</FormMessage>}
          <Button type="submit" size="lg" className="h-12 rounded-full px-8" disabled={mutation.isPending}>{mutation.isPending ? "Sending…" : "Send message"}</Button>
        </form>
      </div>
    </>
  );
}
