import { Link, createFileRoute, notFound, useRouter } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, CircleCheckBig } from "lucide-react";
import { useEffect, useState } from "react";
import { FormMessage, RouteError } from "@/components/site/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDateTime, formatKES, titleCase } from "@/lib/format";
import { getCheckoutConfig, getOrder, payWithMpesa } from "@/lib/public.functions";
import { compact, flag, str } from "@/lib/search";
import { safePublicQuery } from "@/lib/site-fallback";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_site/order/$orderNumber")({
  validateSearch: (s: Record<string, unknown>) => compact({ token: str(s, "token"), new: flag(s, "new") }),
  loaderDeps: ({ search }) => ({ token: search.token }),
  loader: async ({ params, deps }) => {
    const order = deps.token
      ? await safePublicQuery(() => getOrder({ data: { orderNumber: params.orderNumber, token: deps.token } }), null)
      : null;
    if (!order) throw notFound();
    return order;
  },
  head: ({ params }) => ({
    meta: [
      { title: `Order ${params.orderNumber} | DEW OPTICALS` }, { name: "description", content: "Track the status of your DEW OPTICALS order." },
      { property: "og:title", content: "Your order | DEW OPTICALS" }, { property: "og:description", content: "Track the status of your DEW OPTICALS order." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
    ],
  }),
  errorComponent: () => <RouteError />,
  notFoundComponent: () => (
    <RouteError title="We couldn't find that order"><Button asChild className="mt-6"><Link to="/track">Track an order</Link></Button></RouteError>
  ),
  component: OrderPage,
});

const STEPS = { delivery: ["placed", "confirmed", "processing", "dispatched", "completed"], pickup: ["placed", "confirmed", "processing", "ready", "completed"], reservation: ["placed", "confirmed", "ready", "completed"] } as const;
const LABELS: Record<string, string> = { placed: "Received", confirmed: "Confirmed", processing: "Being prepared", ready: "Ready at branch", dispatched: "Out for delivery", completed: "Completed", cancelled: "Cancelled" };

function OrderPage() {
  const order = Route.useLoaderData();
  const search = Route.useSearch();
  const { orderNumber } = Route.useParams();
  const router = useRouter();
  const fetchConfig = useServerFn(getCheckoutConfig);
  const config = useQuery({ queryKey: ["checkout-config"], queryFn: () => fetchConfig(), staleTime: 300_000 });
  const payFn = useServerFn(payWithMpesa);
  const [phone, setPhone] = useState(`0${order.phone.slice(3)}`);
  const [payResult, setPayResult] = useState<{ ok: boolean; message: string } | null>(null);
  const pay = useMutation({
    mutationFn: () => payFn({ data: { orderNumber, token: search.token ?? "", phone } }),
    onSuccess: (r) => { setPayResult(r); void router.invalidate(); },
    onError: () => setPayResult({ ok: false, message: "We could not start the payment." }),
  });

  // While an M-Pesa prompt is waiting for the customer's PIN, check for the result every few seconds.
  const waiting = order.payment_status === "pending";
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setInterval(() => { void router.invalidate(); }, 5000);
    const stop = window.setTimeout(() => window.clearInterval(timer), 120_000);
    return () => { window.clearInterval(timer); window.clearTimeout(stop); };
  }, [waiting, router]);

  const steps: readonly string[] = STEPS[order.fulfilment as keyof typeof STEPS] ?? STEPS.delivery;
  const current = steps.indexOf(order.status);
  const cancelled = order.status === "cancelled";
  const canPayOnline = config.data?.mpesaEnabled === true && !cancelled && order.payment_status !== "paid" && order.fulfilment !== "reservation";

  return (
    <div className="container-page max-w-4xl py-12">
      {search.new && (
        <div className="mb-8 flex items-start gap-4 rounded-2xl border border-success/40 bg-card p-6">
          <CircleCheckBig className="mt-0.5 size-7 shrink-0 text-success" />
          <div>
            <h2 className="text-lg font-semibold">{order.fulfilment === "reservation" ? "Your reservation is in" : "Thank you — we have your order"}</h2>
            <p className="mt-1 text-sm text-muted-foreground">Save this page's address to check progress any time, or use Track an order with your order number and phone.</p>
          </div>
        </div>
      )}
      <p className="eyebrow">{order.fulfilment === "reservation" ? "In-store reservation" : "Order"}</p>
      <h1 className="mt-2 text-4xl font-bold">{order.order_number}</h1>
      <p className="mt-2 text-muted-foreground">Placed {formatDateTime(order.created_at)} · {order.customer_name}</p>

      <section aria-label="Order progress" className="mt-8 rounded-2xl border bg-card p-6">
        {cancelled ? <p className="font-semibold text-destructive">This order was cancelled.</p> : (
          <ol className="grid gap-4 sm:grid-flow-col sm:auto-cols-fr">
            {steps.map((step, i) => (
              <li key={step} aria-current={i === current ? "step" : undefined} className="flex items-center gap-3 sm:flex-col sm:items-start">
                <span className={cn("grid size-8 shrink-0 place-items-center rounded-full border-2 text-sm font-semibold", i <= current ? "border-secondary bg-secondary text-secondary-foreground" : "text-muted-foreground")}>{i < current ? <Check className="size-4" /> : i + 1}</span>
                <span className={cn("text-sm", i <= current ? "font-semibold" : "text-muted-foreground")}>{LABELS[step]}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="mt-8 grid gap-8 md:grid-cols-[minmax(0,1fr)_18rem]">
        <section className="rounded-2xl border bg-card p-6">
          <h2 className="font-semibold">Items</h2>
          <ul className="mt-4 divide-y">
            {order.items.map((item, i) => (
              <li key={i} className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-4 py-3">
                <div className="aspect-square overflow-hidden rounded-lg bg-muted">{item.image && <img src={item.image} alt="" className="size-full object-cover" />}</div>
                <div className="min-w-0"><p className="truncate font-medium">{item.name}</p><p className="text-sm text-muted-foreground">{item.variant_name} × {item.quantity}</p></div>
                <p className="font-medium">{formatKES(item.unit_price * item.quantity)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd>{formatKES(order.subtotal)}</dd></div>
            {order.discount > 0 && <div className="flex justify-between"><dt className="text-muted-foreground">Discount</dt><dd>− {formatKES(order.discount)}</dd></div>}
            {order.fulfilment === "delivery" && <div className="flex justify-between"><dt className="text-muted-foreground">Delivery</dt><dd>{order.delivery_fee === null ? "To be confirmed" : order.delivery_fee === 0 ? "Free" : formatKES(order.delivery_fee)}</dd></div>}
            <div className="flex justify-between border-t pt-3 text-base font-semibold"><dt>Total</dt><dd>{formatKES(order.total)}</dd></div>
          </dl>
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border bg-card p-6 text-sm">
            <h2 className="text-base font-semibold">{order.fulfilment === "delivery" ? "Delivery" : order.fulfilment === "pickup" ? "Pickup" : "Reserved at"}</h2>
            <p className="mt-2 text-muted-foreground">{order.fulfilment === "delivery" ? `${titleCase(order.delivery_area ?? "")} — ${order.delivery_address ?? ""}` : order.branch_name}</p>
            <h2 className="mt-5 text-base font-semibold">Payment</h2>
            <p className="mt-2 text-muted-foreground">{titleCase(order.payment_method)} · <span className={order.payment_status === "paid" ? "font-semibold text-success" : ""}>{titleCase(order.payment_status)}</span></p>
            {waiting && <p role="status" className="mt-2">Waiting for you to approve the M-Pesa prompt on your phone…</p>}
          </section>

          {canPayOnline && (
            <section className="rounded-2xl border bg-card p-6">
              <h2 className="font-semibold">Pay with M-Pesa</h2>
              <Label htmlFor="mpesa-phone" className="mt-3 block text-sm">M-Pesa number</Label>
              <Input id="mpesa-phone" type="tel" className="mt-2" value={phone} onChange={(e) => setPhone(e.target.value)} />
              <Button className="mt-3 w-full" disabled={pay.isPending} onClick={() => pay.mutate()}>{pay.isPending ? "Sending prompt…" : `Pay ${formatKES(order.total)}`}</Button>
              {payResult && <div className="mt-3"><FormMessage ok={payResult.ok}>{payResult.message}</FormMessage></div>}
            </section>
          )}
        </div>
      </div>

      {order.events.length > 0 && (
        <section className="mt-8 rounded-2xl border bg-card p-6">
          <h2 className="font-semibold">Updates</h2>
          <ol className="mt-4 space-y-3 text-sm">
            {order.events.map((e, i) => (
              <li key={i} className="grid grid-cols-[minmax(0,1fr)_auto] gap-4">
                <span><span className="font-medium">{LABELS[e.status] ?? titleCase(e.status)}</span>{e.note && <span className="text-muted-foreground"> — {e.note}</span>}</span>
                <time className="text-muted-foreground">{formatDateTime(e.created_at)}</time>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
