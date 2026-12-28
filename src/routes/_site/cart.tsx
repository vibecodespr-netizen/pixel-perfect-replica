import { Link, createFileRoute } from "@tanstack/react-router";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useEffect } from "react";
import { SampleBadge } from "@/components/site/ProductCard";
import { PageHeader } from "@/components/site/SiteShell";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCartLines } from "@/hooks/use-cart-lines";
import { cart } from "@/lib/cart";
import { formatKES } from "@/lib/format";

export const Route = createFileRoute("/_site/cart")({
  head: () => ({
    meta: [
      { title: "Your cart | DEW OPTICALS" }, { name: "description", content: "Review the eyewear in your cart before checkout." },
      { property: "og:title", content: "Your cart | DEW OPTICALS" }, { property: "og:description", content: "Review the eyewear in your cart before checkout." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { items, lines, missing, subtotal, isLoading, isError } = useCartLines();
  // Items that were removed from the shop are dropped from the cart.
  useEffect(() => { missing.forEach((m) => cart.remove(m.variant_id)); }, [missing]);

  return (
    <>
      <PageHeader eyebrow="Shop" title="Your cart" />
      <div className="container-page py-10">
        {items.length === 0 ? (
          <div className="rounded-2xl border bg-card p-12 text-center">
            <ShoppingBag className="mx-auto size-10 text-muted-foreground" />
            <h2 className="mt-4 text-xl font-semibold">Your cart is empty</h2>
            <p className="mt-2 text-muted-foreground">Find a frame you love, or let the Frame Finder suggest some.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button asChild><Link to="/eyewear">Browse eyewear</Link></Button>
              <Button asChild variant="outline"><Link to="/frame-finder">Open Frame Finder</Link></Button>
            </div>
          </div>
        ) : isLoading ? (
          <div className="space-y-4">{items.map((i) => <Skeleton key={i.variant_id} className="h-28 rounded-2xl" />)}</div>
        ) : isError ? (
          <p role="alert" className="rounded-2xl border bg-card p-8 text-center">We could not load your cart. Please refresh the page.</p>
        ) : (
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <ul className="divide-y rounded-2xl border bg-card">
              {lines.map((line) => (
                <li key={line.variant_id} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-4 p-4 sm:grid-cols-[7rem_minmax(0,1fr)_auto] sm:items-center sm:p-5">
                  <Link to="/eyewear/$slug" params={{ slug: line.slug }} className="aspect-square overflow-hidden rounded-xl bg-muted">
                    {line.image && <img src={line.image} alt="" className="size-full object-cover" />}
                  </Link>
                  <div className="min-w-0">
                    <Link to="/eyewear/$slug" params={{ slug: line.slug }} className="block truncate font-semibold hover:text-secondary">{line.name}</Link>
                    <p className="text-sm text-muted-foreground">{line.variant_name} {line.is_sample && <SampleBadge className="ml-1" />}</p>
                    <p className="mt-1 text-sm font-medium">{formatKES(line.unit_price)}</p>
                    {line.stock < line.quantity && <p role="alert" className="mt-1 text-sm text-destructive">{line.stock === 0 ? "Now out of stock" : `Only ${line.stock} left`}</p>}
                  </div>
                  <div className="col-span-2 flex items-center justify-between gap-4 sm:col-span-1 sm:flex-col sm:items-end">
                    <div className="inline-flex items-center rounded-full border">
                      <Button variant="ghost" size="icon" className="rounded-full" aria-label={`Decrease quantity of ${line.name}`} onClick={() => cart.set(line.variant_id, line.quantity - 1)}><Minus className="size-4" /></Button>
                      <span className="w-8 text-center text-sm font-semibold">{line.quantity}</span>
                      <Button variant="ghost" size="icon" className="rounded-full" aria-label={`Increase quantity of ${line.name}`} disabled={line.quantity >= Math.min(line.stock, 10)} onClick={() => cart.set(line.variant_id, line.quantity + 1)}><Plus className="size-4" /></Button>
                    </div>
                    <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => cart.remove(line.variant_id)}><Trash2 className="size-4" /> Remove</Button>
                  </div>
                </li>
              ))}
            </ul>
            <aside className="h-fit rounded-2xl border bg-card p-6">
              <h2 className="text-lg font-semibold">Summary</h2>
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd className="font-semibold">{formatKES(subtotal)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Delivery</dt><dd>Calculated at checkout</dd></div>
              </dl>
              <Button asChild size="lg" className="mt-6 h-12 w-full rounded-full"><Link to="/checkout">Checkout</Link></Button>
              <Button asChild variant="outline" size="lg" className="mt-3 h-12 w-full rounded-full"><Link to="/checkout" search={{ mode: "reservation" }}>Reserve in store instead</Link></Button>
              <p className="mt-4 text-xs text-muted-foreground">Prices are for frames. Prescription lenses are quoted by our team after your order.</p>
            </aside>
          </div>
        )}
      </div>
    </>
  );
}
