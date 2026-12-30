import { Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { useWishlist } from "@/hooks/use-site";
import { formatKES } from "@/lib/format";
import type { Product } from "@/lib/types";
import { cn } from "@/lib/utils";
import { normalizeImageUrl, handleImageError } from "@/lib/image-normalizer";

export function SampleBadge({ className }: { className?: string | undefined }) {
  return <span className={cn("rounded-full bg-warning px-2.5 py-0.5 text-[0.68rem] font-bold uppercase tracking-wider text-pearl", className)}>Sample</span>;
}

export function WishlistButton({ productId, className }: { productId: string; className?: string | undefined }) {
  const wishlist = useWishlist();
  const saved = wishlist.ids.includes(productId);
  return (
    <button
      type="button" aria-pressed={saved} aria-label={saved ? "Remove from wishlist" : "Save to wishlist"} disabled={wishlist.pending}
      onClick={(e) => {
        e.preventDefault();
        if (!wishlist.signedIn) { toast.info("Sign in to save frames to your wishlist.", { description: "Use the account icon at the top of the page." }); return; }
        wishlist.toggle(productId);
      }}
      className={cn("grid size-10 place-items-center rounded-full bg-card/90 text-foreground shadow-xs backdrop-blur transition-colors hover:text-secondary", className)}
    >
      <Heart className={cn("size-5", saved && "fill-secondary text-secondary")} />
    </button>
  );
}

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean | undefined }) {
  const inStock = product.variants.some((v) => v.stock > 0);
  const onSale = product.price_kes !== null && product.compare_at_price_kes !== null && product.compare_at_price_kes > product.price_kes;
  return (
    <article className="group relative">
      <Link to="/eyewear/$slug" params={{ slug: product.slug }} className="block">
        <div className="relative aspect-square overflow-hidden rounded-2xl bg-muted">
          {product.images[0] ? (
            <img src={normalizeImageUrl(product.images[0])} onError={handleImageError} alt={product.name} width={600} height={600} loading={priority ? "eager" : "lazy"} className="size-full object-cover transition-transform duration-700 group-hover:scale-105" />
          ) : (
            <div className="grid size-full place-items-center text-sm text-muted-foreground">Photo coming soon</div>
          )}
          <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
            {product.is_sample && <SampleBadge />}
            {!inStock && <span className="rounded-full bg-primary px-2.5 py-0.5 text-[0.68rem] font-semibold text-primary-foreground">Out of stock</span>}
          </div>
        </div>
        <div className="mt-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {product.brand && <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{product.brand}</p>}
            <h3 className="truncate font-semibold">{product.name}</h3>
            <p className="mt-0.5 text-sm">
              <span className="font-semibold">{formatKES(product.price_kes)}</span>
              {onSale && <span className="ml-2 text-muted-foreground line-through">{formatKES(product.compare_at_price_kes)}</span>}
            </p>
          </div>
          <ul aria-label="Colours" className="mt-1 flex shrink-0 gap-1">
            {product.variants.slice(0, 4).map((v) => (
              <li key={v.id} title={v.color_name} className="size-4 rounded-full border border-foreground/20" style={{ backgroundColor: v.color_hex }}><span className="sr-only">{v.color_name}</span></li>
            ))}
          </ul>
        </div>
      </Link>
      <WishlistButton productId={product.id} className="absolute right-3 top-3" />
    </article>
  );
}

export function SampleNotice() {
  return (
    <p className="rounded-xl border border-warning/40 bg-card p-4 text-sm">
      <SampleBadge className="mr-2" /> Items marked Sample are placeholders for trying out the shop. They are not real DEW OPTICALS stock or prices.
    </p>
  );
}
