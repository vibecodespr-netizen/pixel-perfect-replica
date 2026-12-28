import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type FormEvent } from "react";
import { Field, FormMessage } from "@/components/site/Field";
import { PageHeader } from "@/components/site/SiteShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useCartLines } from "@/hooks/use-cart-lines";
import { useAccount, useSite } from "@/hooks/use-site";
import { cart } from "@/lib/cart";
import { formatKES, normalizeKenyanPhone } from "@/lib/format";
import { computeTotals, type DeliveryArea, type Fulfilment, type PromoRule } from "@/lib/pricing";
import { applyPromo, createOrder, getCheckoutConfig } from "@/lib/public.functions";
import { compact, str } from "@/lib/search";

export const Route = createFileRoute("/_site/checkout")({
  validateSearch: (s: Record<string, unknown>) => compact({ mode: str(s, "mode") === "reservation" ? ("reservation" as const) : undefined }),
  head: () => ({
    meta: [
      { title: "Checkout | DEW OPTICALS" }, { name: "description", content: "Complete your DEW OPTICALS order: delivery, branch pickup or in-store reservation." },
      { property: "og:title", content: "Checkout | DEW OPTICALS" }, { property: "og:description", content: "Complete your DEW OPTICALS order." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
    ],
  }),
  component: Checkout,
});

type Payment = "mpesa" | "pay_on_pickup" | "pay_on_delivery";

function Checkout() {
  const { mode } = Route.useSearch();
  const navigate = useNavigate();
  const { branches, settings } = useSite();
  const { items, lines, subtotal, isLoading } = useCartLines();
  const account = useAccount();
  const fetchConfig = useServerFn(getCheckoutConfig);
  const config = useQuery({ queryKey: ["checkout-config"], queryFn: () => fetchConfig(), staleTime: 300_000 });
  const promoFn = useServerFn(applyPromo);
  const orderFn = useServerFn(createOrder);

  const [fulfilment, setFulfilment] = useState<Fulfilment>(mode ?? "delivery");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [branchId, setBranchId] = useState(branches[0]?.id ?? "");
  const [area, setArea] = useState<DeliveryArea>("nairobi");
  const [address, setAddress] = useState("");
  const [payment, setPayment] = useState<Payment>("pay_on_delivery");
  const [notes, setNotes] = useState("");
  const [code, setCode] = useState("");
  const [promo, setPromo] = useState<PromoRule | null>(null);
  const [promoMessage, setPromoMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);

  // Prefill from the signed-in customer's saved details, without overwriting what they typed.
  const profile = account.data?.profile;
  useEffect(() => {
    if (!profile) return;
    setName((v) => v || (profile.display_name?.includes("@") ? "" : (profile.display_name ?? "")));
    setEmail((v) => v || (profile.email ?? ""));
    setPhone((v) => v || (profile.phone ? `0${profile.phone.slice(3)}` : ""));
  }, [profile]);

  const mpesaEnabled = config.data?.mpesaEnabled === true;
  const isDelivery = fulfilment === "delivery";
  const effectivePayment: Payment = fulfilment === "reservation" ? "pay_on_pickup" : payment === "mpesa" ? (mpesaEnabled ? "mpesa" : isDelivery ? "pay_on_delivery" : "pay_on_pickup") : isDelivery ? "pay_on_delivery" : "pay_on_pickup";
  const priced = lines.filter((l) => l.unit_price !== null).map((l) => ({ unit_price: l.unit_price ?? 0, quantity: l.quantity }));
  const totals = computeTotals(priced, promo, fulfilment, isDelivery ? area : null, settings);

  const promoMutation = useMutation({
    mutationFn: () => promoFn({ data: { code, subtotal } }),
    onSuccess: (r) => { setPromo(r.ok ? r.promo : null); setPromoMessage({ ok: r.ok, text: r.message }); },
    onError: () => setPromoMessage({ ok: false, text: "We could not check that code." }),
  });

  const order = useMutation({
    mutationFn: () => orderFn({
      data: {
        items: items.map((i) => ({ variant_id: i.variant_id, quantity: i.quantity })), customer_name: name, phone, email: email || undefined,
        fulfilment, branch_id: isDelivery ? undefined : branchId, delivery_area: isDelivery ? area : undefined, delivery_address: isDelivery ? address : undefined,
        payment_method: effectivePayment, promo_code: promo?.code, notes: notes || undefined,
      },
    }),
    onSuccess: (r) => {
      if (!r.ok) { setFailure(r.message); return; }
      cart.clear();
      void navigate({ to: "/order/$orderNumber", params: { orderNumber: r.order_number }, search: { token: r.token, new: true } });
    },
    onError: () => setFailure("Please check your details and try again."),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next["name"] = "Enter your full name.";
    if (!normalizeKenyanPhone(phone)) next["phone"] = "Enter a Kenyan mobile number, for example 0712 345 678.";
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next["email"] = "Enter a valid email address.";
    if (isDelivery && address.trim().length < 5) next["address"] = "Enter your delivery address.";
    if (!isDelivery && !branchId) next["branch"] = "Choose a branch.";
    setErrors(next);
    setFailure(null);
    if (Object.keys(next).length === 0) order.mutate();
  };

  if (items.length === 0) {
    return (
      <>
        <PageHeader eyebrow="Shop" title="Checkout" />
        <div className="container-page py-16 text-center">
          <p className="text-muted-foreground">Your cart is empty.</p>
          <Button asChild className="mt-6"><Link to="/eyewear">Browse eyewear</Link></Button>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader eyebrow="Shop" title={fulfilment === "reservation" ? "Reserve in store" : "Checkout"} intro={fulfilment === "reservation" ? "We hold your frames at the branch you choose. Try them on and pay in store." : undefined} />
      <form onSubmit={submit} noValidate className="container-page grid gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-10">
          <section>
            <h2 className="text-xl font-semibold">How would you like to receive your order?</h2>
            <RadioGroup value={fulfilment} onValueChange={(v) => setFulfilment(v as Fulfilment)} className="mt-4 grid gap-3 sm:grid-cols-3">
              {([["delivery", "Delivery", "To your address in Kenya"], ["pickup", "Branch pickup", "Collect from Nairobi or Thika"], ["reservation", "Reserve in store", "Try on first, pay in store"]] as const).map(([value, title, text]) => (
                <Label key={value} htmlFor={`f-${value}`} className="flex cursor-pointer items-start gap-3 rounded-2xl border bg-card p-4 has-[:checked]:border-secondary has-[:checked]:ring-1 has-[:checked]:ring-secondary">
                  <RadioGroupItem id={`f-${value}`} value={value} className="mt-0.5" />
                  <span><span className="block font-semibold">{title}</span><span className="mt-1 block text-sm font-normal text-muted-foreground">{text}</span></span>
                </Label>
              ))}
            </RadioGroup>
          </section>

          <section>
            <h2 className="text-xl font-semibold">Your details</h2>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <Field id="name" label="Full name" error={errors["name"]}><Input id="name" autoComplete="name" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors["name"]} /></Field>
              <Field id="phone" label="Mobile number" hint="Kenyan number, e.g. 0712 345 678" error={errors["phone"]}><Input id="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={!!errors["phone"]} /></Field>
              <Field id="email" label="Email" optional error={errors["email"]}><Input id="email" type="email" autoComplete="email" maxLength={255} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
            </div>
          </section>

          {isDelivery ? (
            <section>
              <h2 className="text-xl font-semibold">Delivery</h2>
              <div className="mt-4 grid gap-5 sm:grid-cols-2">
                <Field id="area" label="Area">
                  <Select value={area} onValueChange={(v) => setArea(v as DeliveryArea)}>
                    <SelectTrigger id="area"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="nairobi">Nairobi</SelectItem><SelectItem value="thika">Thika</SelectItem><SelectItem value="other">Rest of Kenya</SelectItem></SelectContent>
                  </Select>
                </Field>
                <div className="sm:col-span-2"><Field id="address" label="Delivery address" hint="Estate, building, street and any landmark" error={errors["address"]}><Textarea id="address" rows={3} maxLength={400} autoComplete="street-address" value={address} onChange={(e) => setAddress(e.target.value)} /></Field></div>
              </div>
            </section>
          ) : (
            <section>
              <h2 className="text-xl font-semibold">{fulfilment === "reservation" ? "Where should we hold it?" : "Pickup branch"}</h2>
              <RadioGroup value={branchId} onValueChange={setBranchId} className="mt-4 grid gap-3 sm:grid-cols-2">
                {branches.map((b) => (
                  <Label key={b.id} htmlFor={`b-${b.id}`} className="flex cursor-pointer items-start gap-3 rounded-2xl border bg-card p-4 has-[:checked]:border-secondary has-[:checked]:ring-1 has-[:checked]:ring-secondary">
                    <RadioGroupItem id={`b-${b.id}`} value={b.id} className="mt-0.5" />
                    <span><span className="block font-semibold">{b.name}</span><span className="mt-1 block text-sm font-normal text-muted-foreground">{b.address ?? b.town}</span></span>
                  </Label>
                ))}
              </RadioGroup>
              {errors["branch"] && <p role="alert" className="mt-2 text-sm text-destructive">{errors["branch"]}</p>}
            </section>
          )}

          {fulfilment !== "reservation" && (
            <section>
              <h2 className="text-xl font-semibold">Payment</h2>
              <RadioGroup value={effectivePayment} onValueChange={(v) => setPayment(v as Payment)} className="mt-4 grid gap-3">
                {mpesaEnabled && (
                  <Label htmlFor="p-mpesa" className="flex cursor-pointer items-start gap-3 rounded-2xl border bg-card p-4 has-[:checked]:border-secondary has-[:checked]:ring-1 has-[:checked]:ring-secondary">
                    <RadioGroupItem id="p-mpesa" value="mpesa" className="mt-0.5" />
                    <span><span className="block font-semibold">M-Pesa</span><span className="mt-1 block text-sm font-normal text-muted-foreground">We send a payment prompt to your phone after you place the order.</span></span>
                  </Label>
                )}
                <Label htmlFor="p-later" className="flex cursor-pointer items-start gap-3 rounded-2xl border bg-card p-4 has-[:checked]:border-secondary has-[:checked]:ring-1 has-[:checked]:ring-secondary">
                  <RadioGroupItem id="p-later" value={isDelivery ? "pay_on_delivery" : "pay_on_pickup"} className="mt-0.5" />
                  <span><span className="block font-semibold">{isDelivery ? "Pay on delivery" : "Pay at the branch"}</span><span className="mt-1 block text-sm font-normal text-muted-foreground">Our team confirms your order by phone first.</span></span>
                </Label>
              </RadioGroup>
              {config.isSuccess && !mpesaEnabled && <p className="mt-3 text-sm text-muted-foreground">Online M-Pesa payment is coming soon.</p>}
            </section>
          )}

          <Field id="notes" label="Notes for our team" optional><Textarea id="notes" rows={3} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Prescription details, preferred delivery time…" /></Field>
        </div>

        <aside className="h-fit rounded-2xl border bg-card p-6 lg:sticky lg:top-28">
          <h2 className="text-lg font-semibold">Order summary</h2>
          {isLoading ? <Skeleton className="mt-4 h-24" /> : (
            <ul className="mt-4 divide-y text-sm">
              {lines.map((l) => (
                <li key={l.variant_id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-3">
                  <span className="min-w-0"><span className="block truncate font-medium">{l.name}</span><span className="text-muted-foreground">{l.variant_name} × {l.quantity}</span></span>
                  <span className="font-medium">{formatKES((l.unit_price ?? 0) * l.quantity)}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 flex gap-2">
            <Label htmlFor="promo" className="sr-only">Promo code</Label>
            <Input id="promo" placeholder="Promo code" maxLength={40} value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setPromo(null); setPromoMessage(null); }} />
            <Button type="button" variant="outline" disabled={!code.trim() || promoMutation.isPending} onClick={() => promoMutation.mutate()}>Apply</Button>
          </div>
          {promoMessage && <p role={promoMessage.ok ? "status" : "alert"} className={`mt-2 text-sm ${promoMessage.ok ? "text-success" : "text-destructive"}`}>{promoMessage.text}</p>}
          <dl className="mt-5 space-y-2 border-t pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd>{formatKES(totals.subtotal)}</dd></div>
            {totals.discount > 0 && <div className="flex justify-between"><dt className="text-muted-foreground">Discount</dt><dd>− {formatKES(totals.discount)}</dd></div>}
            {isDelivery && <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Delivery</dt><dd className="text-right">{totals.deliveryFee === null ? "Confirmed by our team" : totals.deliveryFee === 0 ? "Free" : formatKES(totals.deliveryFee)}</dd></div>}
            <div className="flex justify-between border-t pt-3 text-base font-semibold"><dt>Total</dt><dd>{formatKES(totals.total)}</dd></div>
          </dl>
          {isDelivery && totals.deliveryFee === null && <p className="mt-3 text-xs text-muted-foreground">We will confirm the delivery fee with you before dispatch.</p>}
          {failure && <div className="mt-4"><FormMessage>{failure}</FormMessage></div>}
          <Button type="submit" size="lg" className="mt-6 h-12 w-full rounded-full" disabled={order.isPending || isLoading}>
            {order.isPending ? "Placing…" : fulfilment === "reservation" ? "Reserve now" : "Place order"}
          </Button>
        </aside>
      </form>
    </>
  );
}
