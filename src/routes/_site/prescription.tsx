import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CircleCheckBig, FileUp, Lock } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Field, FormMessage } from "@/components/site/Field";
import { PageHeader } from "@/components/site/SiteShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { normalizeKenyanPhone } from "@/lib/format";
import { LENSES } from "@/lib/lens-data";
import { sendPrescription } from "@/lib/public.functions";

export const Route = createFileRoute("/_site/prescription")({
  head: () => ({
    meta: [
      { title: "Upload Your Prescription for a Lens Quotation | DEW OPTICALS" },
      { name: "description", content: "Upload a photo or PDF of your glasses prescription and the DEW OPTICALS team will send you a quotation for lenses and frames." },
      { property: "og:title", content: "Upload your prescription | DEW OPTICALS" },
      { property: "og:description", content: "Send us your prescription and get a quotation for lenses and frames." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Prescription,
});

function Prescription() {
  const send = useServerFn(sendPrescription);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [lens, setLens] = useState("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ ok: boolean; message: string; reference?: string } | null>(null);

  const mutation = useMutation({
    mutationFn: () => {
      const form = new FormData();
      form.set("name", name); form.set("phone", phone); form.set("email", email); form.set("lens_interest", lens); form.set("notes", notes);
      if (file) form.set("file", file);
      return send({ data: form });
    },
    onSuccess: setResult,
    onError: () => setResult({ ok: false, message: "We could not send your prescription. Check the form and try again." }),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next["name"] = "Enter your full name.";
    if (!normalizeKenyanPhone(phone)) next["phone"] = "Enter a Kenyan mobile number, for example 0712 345 678.";
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next["email"] = "Enter a valid email address.";
    if (!file) next["file"] = "Attach a photo or PDF of your prescription.";
    else if (file.size > 10 * 1024 * 1024) next["file"] = "The file is larger than 10 MB.";
    setErrors(next);
    setResult(null);
    if (Object.keys(next).length === 0) mutation.mutate();
  };

  if (result?.ok) {
    return (
      <div className="container-page max-w-xl py-24 text-center">
        <CircleCheckBig className="mx-auto size-12 text-success" />
        <h1 className="mt-6 text-3xl font-bold">We have your prescription</h1>
        <p className="mt-3 text-muted-foreground">Reference <strong className="text-foreground">{result.reference}</strong>. Our team will review it and contact you on {phone} with a quotation.</p>
        <Button asChild className="mt-8 rounded-full px-7"><Link to="/eyewear">Browse frames meanwhile</Link></Button>
      </div>
    );
  }

  return (
    <>
      <PageHeader eyebrow="Quotation" title="Upload your prescription" intro="Send us a clear photo or PDF and we will reply with a quotation for lenses, with or without new frames." />
      <form onSubmit={submit} noValidate className="container-page grid max-w-5xl gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-5">
          <Field id="rx-file" label="Prescription photo or PDF" hint="JPG, PNG, WebP or PDF, up to 10 MB" error={errors["file"]}>
            <label htmlFor="rx-file" className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed bg-card p-8 text-center hover:border-secondary">
              <FileUp className="size-8 text-secondary" />
              <span className="font-medium">{file ? file.name : "Choose a file"}</span>
              {file && <span className="text-sm text-muted-foreground">{(file.size / 1024 / 1024).toFixed(1)} MB · tap to change</span>}
              <input id="rx-file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </label>
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="rx-name" label="Full name" error={errors["name"]}><Input id="rx-name" autoComplete="name" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field id="rx-phone" label="Mobile number" hint="Kenyan number, e.g. 0712 345 678" error={errors["phone"]}><Input id="rx-phone" type="tel" autoComplete="tel" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
            <Field id="rx-email" label="Email" optional error={errors["email"]}><Input id="rx-email" type="email" autoComplete="email" maxLength={255} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
            <Field id="rx-lens" label="Lenses you're interested in" optional>
              <Select value={lens} onValueChange={setLens}>
                <SelectTrigger id="rx-lens"><SelectValue placeholder="Not sure yet" /></SelectTrigger>
                <SelectContent>{LENSES.map((l) => <SelectItem key={l.id} value={l.name}>{l.name}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
          </div>
          <Field id="rx-notes" label="Notes" optional><Textarea id="rx-notes" rows={4} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="A frame you like, when the prescription was issued, your budget…" /></Field>
          {result && !result.ok && <FormMessage>{result.message}</FormMessage>}
          <Button type="submit" size="lg" className="h-12 rounded-full px-8" disabled={mutation.isPending}>{mutation.isPending ? "Uploading…" : "Request quotation"}</Button>
        </div>
        <aside className="h-fit space-y-4 rounded-2xl border bg-card p-6 text-sm">
          <p className="flex gap-3"><Lock className="size-5 shrink-0 text-secondary" /> Your prescription is stored privately. Only DEW OPTICALS staff can open it.</p>
          <p className="text-muted-foreground">Prescriptions are usually valid for up to two years. If yours is older, or your vision has changed, book an examination first.</p>
          <Button asChild variant="outline" className="w-full"><Link to="/book">Book an eye exam</Link></Button>
        </aside>
      </form>
    </>
  );
}
