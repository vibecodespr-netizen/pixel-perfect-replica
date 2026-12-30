import { Link, createFileRoute } from "@tanstack/react-router";
import { SlidersHorizontal, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { RouteError } from "@/components/site/Field";
import { ProductCard, SampleNotice } from "@/components/site/ProductCard";
import { PageHeader } from "@/components/site/SiteShell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useSite } from "@/hooks/use-site";
import { FRAME_SHAPES } from "@/lib/frame-finder";
import { titleCase } from "@/lib/format";
import { getProducts } from "@/lib/public.functions";
import { safePublicQuery } from "@/lib/site-fallback";
import { compact, flag, num, str } from "@/lib/search";

const SORTS = [["featured", "Featured"], ["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"], ["name", "Name A–Z"]] as const;
const GENDERS = ["women", "men", "kids"] as const;
const MATERIALS = ["acetate", "metal", "titanium"] as const;

export const Route = createFileRoute("/_site/eyewear/")({
  validateSearch: (s: Record<string, unknown>) =>
    compact({
      category: str(s, "category"), q: str(s, "q", 60), shape: str(s, "shape"), gender: str(s, "gender"), material: str(s, "material"),
      min: num(s, "min"), max: num(s, "max"), stock: flag(s, "stock"), sort: str(s, "sort"), page: num(s, "page"),
    }),
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) =>
    safePublicQuery(
      () => getProducts({ data: { ...deps, page: Math.max(deps.page ?? 1, 1), pageSize: 12 } }),
      { products: [], total: 0, page: Math.max(deps.page ?? 1, 1), pageSize: 12 },
    ),
  head: () => ({
    meta: [
      { title: "Eyewear — Eyeglasses, Sunglasses & Contact Lenses | DEW OPTICALS" },
      { name: "description", content: "Browse eyeglasses, sunglasses, blue-light glasses and contact lenses priced in KES. Filter by shape, material and price, then order online or reserve in store." },
      { property: "og:title", content: "Eyewear | DEW OPTICALS" },
      { property: "og:description", content: "Premium frames and lenses in Nairobi and Thika, priced in Kenyan Shillings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: () => <RouteError />,
  notFoundComponent: () => <RouteError title="Page not found" />,
  component: Catalogue,
});

function Catalogue() {
  const data = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { categories } = useSite();
  const [min, setMin] = useState(search.min?.toString() ?? "");
  const [max, setMax] = useState(search.max?.toString() ?? "");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const set = (patch: { [K in keyof typeof search]?: (typeof search)[K] | undefined }) => {
    void navigate({ to: ".", search: (prev) => compact({ ...prev, ...patch, page: undefined }) });
  };
  const applyPrice = (e: FormEvent) => {
    e.preventDefault();
    set({ min: min ? Math.max(0, Number(min)) || undefined : undefined, max: max ? Math.max(0, Number(max)) || undefined : undefined });
  };
  const activeCount = [search.category, search.shape, search.gender, search.material, search.min, search.max, search.stock, search.q].filter((v) => v !== undefined).length;
  const pages = Math.max(1, Math.ceil(data.total / data.pageSize));
  const currentCategory = categories.find((c) => c.slug === search.category);

  const filters = (
    <div className="space-y-8">
      <FilterGroup title="Category">
        <Chip active={!search.category} onClick={() => set({ category: undefined })}>All</Chip>
        {categories.map((c) => <Chip key={c.id} active={search.category === c.slug} onClick={() => set({ category: c.slug })}>{c.name}</Chip>)}
      </FilterGroup>
      <FilterGroup title="Frame shape">
        {FRAME_SHAPES.map((s) => <Chip key={s} active={search.shape === s} onClick={() => set({ shape: search.shape === s ? undefined : s })}>{titleCase(s)}</Chip>)}
      </FilterGroup>
      <FilterGroup title="For">
        {GENDERS.map((g) => <Chip key={g} active={search.gender === g} onClick={() => set({ gender: search.gender === g ? undefined : g })}>{titleCase(g)}</Chip>)}
      </FilterGroup>
      <FilterGroup title="Material">
        {MATERIALS.map((m) => <Chip key={m} active={search.material === m} onClick={() => set({ material: search.material === m ? undefined : m })}>{titleCase(m)}</Chip>)}
      </FilterGroup>
      <form onSubmit={applyPrice}>
        <h3 className="text-sm font-semibold">Price (KES)</h3>
        <div className="mt-3 flex items-center gap-2">
          <Label htmlFor="min-price" className="sr-only">Minimum price</Label>
          <Input id="min-price" inputMode="numeric" placeholder="Min" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} />
          <span aria-hidden>–</span>
          <Label htmlFor="max-price" className="sr-only">Maximum price</Label>
          <Input id="max-price" inputMode="numeric" placeholder="Max" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} />
          <Button type="submit" variant="outline">Apply</Button>
        </div>
      </form>
      <div className="flex items-center gap-3">
        <Checkbox id="in-stock" checked={search.stock === true} onCheckedChange={(v) => set({ stock: v === true ? true : undefined })} />
        <Label htmlFor="in-stock">In stock only</Label>
      </div>
      {activeCount > 0 && (
        <Button variant="ghost" className="px-0 text-secondary" onClick={() => { setMin(""); setMax(""); void navigate({ to: ".", search: {} }); }}>
          <X className="size-4" /> Clear all filters
        </Button>
      )}
    </div>
  );

  return (
    <>
      <PageHeader eyebrow="Eyewear" title={currentCategory?.name ?? "All eyewear"} intro={currentCategory?.description ?? "Frames, sunglasses and lenses selected for quality, comfort and style."} />
      <div className="container-page grid gap-10 py-10 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside aria-label="Filters" className="hidden lg:block">{filters}</aside>
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {data.total} {data.total === 1 ? "item" : "items"}{search.q ? ` for “${search.q}”` : ""}
            </p>
            <div className="flex items-center gap-2">
              <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" className="lg:hidden"><SlidersHorizontal className="size-4" /> Filters{activeCount > 0 ? ` (${activeCount})` : ""}</Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-[88vw] max-w-sm overflow-y-auto p-6">
                  <SheetTitle>Filters</SheetTitle>
                  <div className="mt-6">{filters}</div>
                  <Button className="mt-8 w-full" onClick={() => setFiltersOpen(false)}>Show {data.total} items</Button>
                </SheetContent>
              </Sheet>
              <Select value={search.sort ?? "featured"} onValueChange={(v) => set({ sort: v === "featured" ? undefined : v })}>
                <SelectTrigger className="w-48" aria-label="Sort by"><SelectValue /></SelectTrigger>
                <SelectContent>{SORTS.map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>

          {data.products.length === 0 ? (
            <div className="mt-10 rounded-2xl border bg-card p-12 text-center">
              <h2 className="text-xl font-semibold">Nothing matches those filters</h2>
              <p className="mt-2 text-muted-foreground">Try removing a filter, or ask our team for help finding a frame.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button onClick={() => { setMin(""); setMax(""); void navigate({ to: ".", search: {} }); }}>Clear filters</Button>
                <Button asChild variant="outline"><Link to="/contact">Contact us</Link></Button>
              </div>
            </div>
          ) : (
            <>
              <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 xl:grid-cols-3">
                {data.products.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 3} />)}
              </div>
              {data.products.some((p) => p.is_sample) && <div className="mt-10"><SampleNotice /></div>}
              {pages > 1 && (
                <nav aria-label="Pages" className="mt-12 flex items-center justify-center gap-4">
                  <Button variant="outline" disabled={data.page <= 1} onClick={() => void navigate({ to: ".", search: (prev) => compact({ ...prev, page: data.page - 1 <= 1 ? undefined : data.page - 1 }) })}>Previous</Button>
                  <span className="text-sm text-muted-foreground">Page {data.page} of {pages}</span>
                  <Button variant="outline" disabled={data.page >= pages} onClick={() => void navigate({ to: ".", search: (prev) => compact({ ...prev, page: data.page + 1 }) })}>Next</Button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-sm font-semibold">{title}</h3>
      <div className="mt-3 flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick}
      className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-secondary"}`}>
      {children}
    </button>
  );
}
