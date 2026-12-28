import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { Field, FormMessage } from "@/components/site/Field";
import { PageHeader } from "@/components/site/SiteShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { findOrder } from "@/lib/public.functions";

export const Route = createFileRoute("/_site/track")({
  head: () => ({
    meta: [
      { title: "Track your order | DEW OPTICALS" }, { name: "description", content: "Check the progress of your DEW OPTICALS order with your order number and phone number." },
      { property: "og:title", content: "Track your order | DEW OPTICALS" }, { property: "og:description", content: "Check the progress of your order with your order number and phone number." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Track,
});

function Track() {
  const navigate = useNavigate();
  const find = useServerFn(findOrder);
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const lookup = useMutation({
    mutationFn: () => find({ data: { orderNumber, phone } }),
    onSuccess: (r) => {
      if (!r.token) { setError("We couldn't find an order with that number and phone. Check both and try again."); return; }
      void navigate({ to: "/order/$orderNumber", params: { orderNumber: orderNumber.trim().toUpperCase() }, search: { token: r.token } });
    },
    onError: () => setError("Enter your order number and the phone number used at checkout."),
  });
  const submit = (e: FormEvent) => { e.preventDefault(); setError(null); lookup.mutate(); };
  return (
    <>
      <PageHeader eyebrow="Orders" title="Track your order" intro="Enter your order number and the mobile number you used at checkout." />
      <form onSubmit={submit} className="container-page max-w-lg space-y-5 py-12">
        <Field id="order-number" label="Order number" hint="For example DEW-1001"><Input id="order-number" required maxLength={30} value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} /></Field>
        <Field id="track-phone" label="Mobile number"><Input id="track-phone" type="tel" required maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
        {error && <FormMessage>{error}</FormMessage>}
        <Button type="submit" size="lg" className="rounded-full px-8" disabled={lookup.isPending}>{lookup.isPending ? "Looking…" : "Find my order"}</Button>
      </form>
    </>
  );
}
