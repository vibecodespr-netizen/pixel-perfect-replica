import { Link, createFileRoute, notFound, useNavigate, useRouter } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Minus, Plus, ScanFace, ShieldCheck, Star, Store, Truck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { SignInControls } from "@/components/site/AuthButtons";
import { RouteError } from "@/components/site/Field";
import { ProductCard, SampleBadge, WishlistButton } from "@/components/site/ProductCard";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useSessionUser } from "@/hooks/use-site";
import { cart } from "@/lib/cart";
import { formatDate, formatKES, titleCase } from "@/lib/format";
import { createReview } from "@/lib/private.functions";
import { getProduct } from "@/lib/public.functions";
import { safePublicQuery } from "@/lib/site-fallback";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_site/eyewear/$slug")({
  loader: async ({ params }) => {
    const data = await safePublicQuery(() => getProduct({ data: { slug: params.slug } }), null);
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Eyewear | DEW OPTICALS" }, { name: "robots", content: "noindex" }] };
    const p = loaderData.product;
    const description = (p.description ?? `${p.name} at DEW OPTICALS, Nairobi and Thika.`).slice(0, 155);
    return {
      meta: [
        { title: `${p.name} — ${formatKES(p.price_kes)} | DEW OPTICALS` },
        { name: "description", content: description },
        { property: "og:title", content: `${p.name} | DEW OPTICALS` },
        { property: "og:description", content: description },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(p.is_sample ? [{ name: "robots", content: "noindex" }] : []),
        ...(p.images[0]?.startsWith("https://") ? [{ property: "og:image", content: p.images[0] }, { name: "twitter:image", content: p.images[0] }] : []),
      ],
    };
  },
  errorComponent: () => <RouteError />,
  notFoundComponent: () => (
    <RouteError title="We couldn't find that frame"><Button asChild className="mt-6"><Link to="/eyewear">Browse eyewear</Link></Button></RouteError>
  ),
  component: ProductPage,
});

function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={cn("size-4", n <= Math.round(value) ? "fill-warning text-warning" : "text-border")} />)}
    </span>
  );
}

function ProductPage() {
  const { product, reviews, related } = Route.useLoaderData();
  const navigate = useNavigate();
  const [image, setImage] = useState(0);
  const firstAvailable = product.variants.find((v) => v.stock > 0) ?? product.variants[0];
  const [variantId, setVariantId] = useState(firstAvailable?.id ?? null);
  const [quantity, setQuantity] = useState(1);
  const variant = product.variants.find((v) => v.id === variantId) ?? null;
  const canBuy = variant !== null && variant.stock > 0 && product.price_kes !== null;
  const average = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  const add = (then?: "reserve") => {
    if (!variant || !canBuy) return;
    cart.add(variant.id, quantity, variant.stock);
    if (then === "reserve") void navigate({ to: "/checkout", search: { mode: "reservation" } });
    else toast.success(`${product.name} added to your cart`, { action: { label: "View cart", onClick: () => void navigate({ to: "/cart" }) } });
  };

  const specs: [string, string | null][] = [
    ["Frame shape", product.frame_shape && titleCase(product.frame_shape)], ["Material", product.frame_material && titleCase(product.frame_material)],
    ["Rim", product.rim_type && titleCase(product.rim_type)], ["For", titleCase(product.gender)],
    ["Lens width", product.lens_width_mm ? `${product.lens_width_mm} mm` : null], ["Bridge", product.bridge_width_mm ? `${product.bridge_width_mm} mm` : null],
    ["Temple length", product.temple_length_mm ? `${product.temple_length_mm} mm` : null],
    ["Suits face shapes", product.face_shapes.length ? product.face_shapes.map(titleCase).join(", ") : null],
  ];
  const jsonLd = product.is_sample ? null : {
    "@context": "https://schema.org", "@type": "Product", name: product.name, ...(product.brand ? { brand: product.brand } : {}),
    ...(product.description ? { description: product.description } : {}), image: product.images,
    ...(product.price_kes !== null ? { offers: { "@type": "Offer", priceCurrency: "KES", price: product.price_kes, availability: canBuy ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" } } : {}),
    ...(reviews.length ? { aggregateRating: { "@type": "AggregateRating", ratingValue: average.toFixed(1), reviewCount: reviews.length } } : {}),
  };

  return (
    <div className="container-page py-8 md:py-12">
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link to="/eyewear" className="hover:text-foreground">Eyewear</Link>
        {product.category && <> / <Link to="/eyewear" search={{ category: product.category.slug }} className="hover:text-foreground">{product.category.name}</Link></>}
        <span aria-current="page"> / {product.name}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
        <div>
          <div className="relative aspect-square overflow-hidden rounded-[2rem] bg-muted">
            {product.images[image] ? <img src={product.images[image]} alt={product.name} width={900} height={900} fetchPriority="high" className="size-full object-cover" /> : <div className="grid size-full place-items-center text-muted-foreground">Photo coming soon</div>}
            {product.is_sample && <SampleBadge className="absolute left-4 top-4" />}
            <WishlistButton productId={product.id} className="absolute right-4 top-4" />
          </div>
          {product.images.length > 1 && (
            <ul className="mt-4 flex gap-3">
              {product.images.map((src, i) => (
                <li key={src}>
                  <button type="button" onClick={() => setImage(i)} aria-label={`Show photo ${i + 1}`} aria-pressed={i === image} className={cn("size-20 overflow-hidden rounded-xl border-2", i === image ? "border-secondary" : "border-transparent")}>
                    <img src={src} alt="" loading="lazy" className="size-full object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          {product.brand && <p className="eyebrow">{product.brand}</p>}
          <h1 className="mt-2 text-3xl font-bold md:text-4xl">{product.name}</h1>
          {reviews.length > 0 && <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-sm text-muted-foreground"><Stars value={average} /> {average.toFixed(1)} · {reviews.length} review{reviews.length === 1 ? "" : "s"}</a>}
          <p className="mt-5 text-2xl font-semibold">
            {formatKES(product.price_kes)}
            {product.price_kes !== null && product.compare_at_price_kes !== null && product.compare_at_price_kes > product.price_kes && <span className="ml-3 text-lg font-normal text-muted-foreground line-through">{formatKES(product.compare_at_price_kes)}</span>}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">Frame price. Prescription lenses are quoted separately.</p>
          {product.is_sample && <p className="mt-4 rounded-xl border border-warning/40 bg-card p-3 text-sm">This is a sample listing for trying out the shop, not real stock or pricing.</p>}
          {product.description && <p className="mt-6 leading-relaxed text-muted-foreground">{product.description}</p>}

          {product.variants.length > 0 && (
            <fieldset className="mt-8">
              <legend className="text-sm font-semibold">Colour: <span className="font-normal text-muted-foreground">{variant?.color_name}</span></legend>
              <div className="mt-3 flex flex-wrap gap-3">
                {product.variants.map((v) => (
                  <button key={v.id} type="button" onClick={() => { setVariantId(v.id); setQuantity(1); }} aria-pressed={v.id === variantId} aria-label={`${v.color_name}${v.stock === 0 ? ", out of stock" : ""}`}
                    className={cn("relative grid size-11 place-items-center rounded-full border-2 transition-colors", v.id === variantId ? "border-secondary" : "border-transparent")}>
                    <span className={cn("size-8 rounded-full border border-foreground/20", v.stock === 0 && "opacity-40")} style={{ backgroundColor: v.color_hex }} />
                    {v.stock === 0 && <span aria-hidden className="absolute h-0.5 w-9 rotate-45 bg-foreground/60" />}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <p className="mt-5 flex items-center gap-2 text-sm font-medium" aria-live="polite">
            {variant === null ? <span className="text-muted-foreground">Ask us about availability</span>
              : variant.stock === 0 ? <span className="text-destructive">Out of stock in this colour</span>
              : <><Check className="size-4 text-success" /> {variant.stock <= 3 ? `Only ${variant.stock} left` : "In stock"}</>}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center rounded-full border">
              <Button variant="ghost" size="icon" className="rounded-full" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity((q) => q - 1)}><Minus className="size-4" /></Button>
              <span className="w-8 text-center font-semibold" aria-live="polite">{quantity}</span>
              <Button variant="ghost" size="icon" className="rounded-full" aria-label="Increase quantity" disabled={!variant || quantity >= Math.min(variant.stock, 10)} onClick={() => setQuantity((q) => q + 1)}><Plus className="size-4" /></Button>
            </div>
            <Button size="lg" className="h-12 flex-1 rounded-full px-8" disabled={!canBuy} onClick={() => add()}>
              {product.price_kes === null ? "Price on request" : canBuy ? "Add to cart" : "Out of stock"}
            </Button>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Button variant="outline" size="lg" className="h-12 rounded-full" disabled={!canBuy} onClick={() => add("reserve")}><Store className="size-4" /> Reserve in store</Button>
            <Button asChild variant="outline" size="lg" className="h-12 rounded-full"><Link to="/try-on" search={{ frame: product.slug }}><ScanFace className="size-4" /> Try it on</Link></Button>
          </div>
          {product.price_kes === null && <Button asChild variant="link" className="mt-2 px-0"><Link to="/contact">Ask for the price</Link></Button>}

          <ul className="mt-8 space-y-3 border-t pt-6 text-sm text-muted-foreground">
            <li className="flex gap-3"><Truck className="size-5 shrink-0 text-secondary" /> Delivery within Kenya, or collect from our Nairobi or Thika branch.</li>
            <li className="flex gap-3"><Store className="size-5 shrink-0 text-secondary" /> Reserve online and try it on in store before you pay.</li>
            <li className="flex gap-3"><ShieldCheck className="size-5 shrink-0 text-secondary" /> Lenses are fitted to your prescription by our team.</li>
          </ul>

          <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-4 border-t pt-6 text-sm">
            {specs.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="text-muted-foreground">{k}</dt><dd className="mt-0.5 font-medium">{v}</dd></div>)}
          </dl>
        </div>
      </div>

      <section id="reviews" className="mt-20 scroll-mt-28 border-t pt-12">
        <h2 className="text-2xl font-bold">Customer reviews</h2>
        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_24rem]">
          <div>
            {reviews.length === 0 ? <p className="text-muted-foreground">No reviews yet. Be the first to share your experience.</p> : (
              <ul className="space-y-6">
                {reviews.map((r) => (
                  <li key={r.id} className="rounded-2xl border bg-card p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2"><Stars value={r.rating} /><span className="text-sm text-muted-foreground">{formatDate(r.created_at)}</span></div>
                    <p className="mt-3 leading-relaxed">{r.body}</p>
                    <p className="mt-3 text-sm font-semibold">{r.author_name}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <ReviewForm productId={product.id} />
        </div>
      </section>

      {related.length > 0 && (
        <section className="mt-20 border-t pt-12">
          <h2 className="text-2xl font-bold">You may also like</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">{related.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}
    </div>
  );
}

function ReviewForm({ productId }: { productId: string }) {
  const { user } = useSessionUser();
  const router = useRouter();
  const send = useServerFn(createReview);
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const mutation = useMutation({
    mutationFn: () => send({ data: { productId, rating, body } }),
    onSuccess: (r) => { setResult(r); if (r.ok) { setBody(""); void router.invalidate(); } },
    onError: () => setResult({ ok: false, message: "Write at least a sentence, then try again." }),
  });
  const submit = (e: FormEvent) => { e.preventDefault(); mutation.mutate(); };
  return (
    <div className="h-fit rounded-2xl border bg-card p-6">
      <h3 className="font-semibold">Write a review</h3>
      {!user ? (
        <div className="mt-3"><p className="mb-4 text-sm text-muted-foreground">Sign in to review this product.</p><SignInControls callbackURL={typeof window === "undefined" ? "/account" : window.location.pathname} /></div>
      ) : (
        <form onSubmit={submit} className="mt-4 space-y-4">
          <fieldset>
            <legend className="text-sm font-medium">Your rating</legend>
            <div className="mt-2 flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} star${n === 1 ? "" : "s"}`} aria-pressed={rating === n} className="p-1">
                  <Star className={cn("size-6", n <= rating ? "fill-warning text-warning" : "text-border")} />
                </button>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="review-body" className="text-sm font-medium">Your review</label>
            <Textarea id="review-body" className="mt-2" rows={4} maxLength={1000} required value={body} onChange={(e) => setBody(e.target.value)} />
          </div>
          {result && <p role={result.ok ? "status" : "alert"} className={cn("text-sm", !result.ok && "text-destructive")}>{result.message}</p>}
          <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? "Sending…" : "Submit review"}</Button>
        </form>
      )}
    </div>
  );
}
