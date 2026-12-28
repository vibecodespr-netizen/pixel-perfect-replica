import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Heart } from "lucide-react";
import { SignInControls } from "@/components/site/AuthButtons";
import { ProductCard } from "@/components/site/ProductCard";
import { PageHeader } from "@/components/site/SiteShell";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSessionUser } from "@/hooks/use-site";
import { getWishlistProducts } from "@/lib/private.functions";

export const Route = createFileRoute("/_site/wishlist")({
  head: () => ({
    meta: [
      { title: "Your wishlist | DEW OPTICALS" }, { name: "description", content: "Frames you have saved at DEW OPTICALS." },
      { property: "og:title", content: "Your wishlist | DEW OPTICALS" }, { property: "og:description", content: "Frames you have saved at DEW OPTICALS." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
    ],
  }),
  component: Wishlist,
});

function Wishlist() {
  const { user, isPending } = useSessionUser();
  const fetchProducts = useServerFn(getWishlistProducts);
  const products = useQuery({ queryKey: ["wishlist-products", user?.id], queryFn: () => fetchProducts(), enabled: !!user, retry: false });
  return (
    <>
      <PageHeader eyebrow="Saved" title="Your wishlist" />
      <div className="container-page py-10">
        {isPending ? <Skeleton className="h-40 rounded-2xl" />
          : !user ? (
            <div className="rounded-2xl border bg-card p-10 text-center">
              <Heart className="mx-auto size-10 text-muted-foreground" />
              <h2 className="mt-4 text-xl font-semibold">Sign in to see your saved frames</h2>
              <p className="mt-2 text-muted-foreground">Your wishlist follows you across your phone and computer.</p>
              <div className="mt-6 flex justify-center"><SignInControls callbackURL="/wishlist" /></div>
            </div>
          ) : products.isLoading ? <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="aspect-square rounded-2xl" />)}</div>
          : products.isError ? <p role="alert" className="rounded-2xl border bg-card p-8 text-center">We could not load your wishlist. Please refresh the page.</p>
          : (products.data ?? []).length === 0 ? (
            <div className="rounded-2xl border bg-card p-10 text-center">
              <h2 className="text-xl font-semibold">Nothing saved yet</h2>
              <p className="mt-2 text-muted-foreground">Tap the heart on any frame to save it here.</p>
              <Button asChild className="mt-6"><Link to="/eyewear">Browse eyewear</Link></Button>
            </div>
          ) : <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">{(products.data ?? []).map((p) => <ProductCard key={p.id} product={p} />)}</div>}
      </div>
    </>
  );
}
