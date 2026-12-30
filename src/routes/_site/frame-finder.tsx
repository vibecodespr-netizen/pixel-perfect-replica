import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, RotateCcw, ScanFace } from "lucide-react";
import { useState } from "react";
import { RouteError } from "@/components/site/Field";
import { SampleBadge } from "@/components/site/ProductCard";
import { AdviceNote, PageHeader } from "@/components/site/SiteShell";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { FACE_SHAPES, FACE_TO_FRAMES, STYLES, USES, recommendFrames, type FaceShape, type StyleId, type UseId } from "@/lib/frame-finder";
import { formatKES, titleCase } from "@/lib/format";
import { getProducts } from "@/lib/public.functions";
import { safePublicQuery } from "@/lib/site-fallback";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_site/frame-finder")({
  loader: () => safePublicQuery(() => getProducts({ data: { pageSize: 200 } }), { products: [], total: 0, page: 1, pageSize: 200 }),
  head: () => ({
    meta: [
      { title: "Frame Finder — Glasses for Your Face Shape | DEW OPTICALS" },
      { name: "description", content: "Answer four quick questions about your face shape and style. The DEW OPTICALS Frame Finder suggests frames and explains every recommendation." },
      { property: "og:title", content: "Frame Finder | DEW OPTICALS" },
      { property: "og:description", content: "Find glasses that suit your face shape, with the reasons behind every suggestion." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: () => <RouteError />,
  notFoundComponent: () => <RouteError title="Page not found" />,
  component: FrameFinder,
});

const BUDGETS: { label: string; value: number | null }[] = [{ label: "Up to KES 5,000", value: 5000 }, { label: "Up to KES 10,000", value: 10000 }, { label: "Up to KES 20,000", value: 20000 }, { label: "No limit", value: null }];

function Option({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" role="radio" aria-checked={selected} onClick={onClick}
      className={cn("relative rounded-2xl border bg-card p-5 text-left transition-colors hover:border-secondary", selected && "border-secondary ring-1 ring-secondary")}>
      {selected && <Check className="absolute right-4 top-4 size-5 text-secondary" />}
      {children}
    </button>
  );
}

function FrameFinder() {
  const { products } = Route.useLoaderData();
  const [step, setStep] = useState(0);
  const [face, setFace] = useState<FaceShape | null>(null);
  const [style, setStyle] = useState<StyleId | null>(null);
  const [use, setUse] = useState<UseId | null>(null);
  const [budget, setBudget] = useState<number | null | undefined>(undefined);
  const answered = [face !== null, style !== null, use !== null, budget !== undefined];
  const done = step === 4 && face && style && use && budget !== undefined;
  const results = done
    ? recommendFrames({ face, style, use, maxPrice: budget }, products.map((p) => ({ ...p, categorySlug: p.category?.slug ?? null, inStock: p.variants.some((v) => v.stock > 0) })))
    : [];
  const restart = () => { setStep(0); setFace(null); setStyle(null); setUse(null); setBudget(undefined); };

  return (
    <>
      <PageHeader eyebrow="Frame finder" title="Frames chosen for your face" intro="Four quick questions. Every suggestion comes with the reasons behind it." />
      <div className="container-page max-w-5xl py-10 md:py-14">
        {!done ? (
          <>
            <div className="flex items-center gap-4">
              <Progress value={(step / 4) * 100} aria-label={`Question ${step + 1} of 4`} className="h-2" />
              <span className="shrink-0 text-sm text-muted-foreground">{step + 1} / 4</span>
            </div>
            <div className="mt-10">
              {step === 0 && (
                <fieldset>
                  <legend className="text-2xl font-bold">Which outline is closest to your face?</legend>
                  <p className="mt-2 text-muted-foreground">Tie your hair back and look straight into a mirror. Compare your forehead, cheekbones and jaw.</p>
                  <div role="radiogroup" className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
                    {FACE_SHAPES.map((f) => (
                      <Option key={f.id} selected={face === f.id} onClick={() => setFace(f.id)}>
                        <svg viewBox="0 0 100 100" className="mx-auto h-24 w-24 text-secondary" aria-hidden><path d={f.path} fill="none" stroke="currentColor" strokeWidth="3" /></svg>
                        <span className="mt-3 block text-center font-semibold">{f.label}</span>
                        <span className="mt-1 block text-center text-sm text-muted-foreground">{f.hint}</span>
                      </Option>
                    ))}
                  </div>
                </fieldset>
              )}
              {step === 1 && (
                <fieldset>
                  <legend className="text-2xl font-bold">What look do you prefer?</legend>
                  <div role="radiogroup" className="mt-6 grid gap-3 md:grid-cols-3">
                    {STYLES.map((s) => <Option key={s.id} selected={style === s.id} onClick={() => setStyle(s.id)}><span className="block pr-6 font-semibold">{s.label}</span><span className="mt-1 block text-sm text-muted-foreground">{s.shapes.map(titleCase).join(", ")}</span></Option>)}
                  </div>
                </fieldset>
              )}
              {step === 2 && (
                <fieldset>
                  <legend className="text-2xl font-bold">What will you mainly use them for?</legend>
                  <div role="radiogroup" className="mt-6 grid gap-3 md:grid-cols-3">
                    {USES.map((u) => <Option key={u.id} selected={use === u.id} onClick={() => setUse(u.id)}><span className="block pr-6 font-semibold">{u.label}</span></Option>)}
                  </div>
                </fieldset>
              )}
              {step === 3 && (
                <fieldset>
                  <legend className="text-2xl font-bold">What is your budget for the frame?</legend>
                  <p className="mt-2 text-muted-foreground">Lenses are quoted separately once we know your prescription.</p>
                  <div role="radiogroup" className="mt-6 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
                    {BUDGETS.map((b) => <Option key={b.label} selected={budget === b.value} onClick={() => setBudget(b.value)}><span className="block pr-6 font-semibold">{b.label}</span></Option>)}
                  </div>
                </fieldset>
              )}
            </div>
            <div className="mt-10 flex justify-between">
              <Button variant="ghost" disabled={step === 0} onClick={() => setStep((s) => s - 1)}><ArrowLeft className="size-4" /> Back</Button>
              <Button size="lg" className="rounded-full px-8" disabled={!answered[step]} onClick={() => setStep((s) => s + 1)}>{step === 3 ? "See my frames" : "Next"} <ArrowRight className="size-4" /></Button>
            </div>
          </>
        ) : (
          <div>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold">{results.length > 0 ? `${results.length} frame${results.length === 1 ? "" : "s"} for a ${face} face` : "No exact matches in stock right now"}</h2>
                <p className="mt-2 max-w-2xl text-muted-foreground">For {face} faces we look for {FACE_TO_FRAMES[face].shapes.slice(0, 4).map(titleCase).join(", ")} shapes, because {FACE_TO_FRAMES[face].why}.</p>
              </div>
              <Button variant="outline" onClick={restart}><RotateCcw className="size-4" /> Start again</Button>
            </div>
            {results.length === 0 ? (
              <div className="mt-8 rounded-2xl border bg-card p-10 text-center">
                <p className="text-muted-foreground">Try a higher budget, or let our team suggest frames in person.</p>
                <div className="mt-6 flex flex-wrap justify-center gap-3"><Button asChild><Link to="/eyewear">Browse all eyewear</Link></Button><Button asChild variant="outline"><Link to="/book" search={{ service: "frame-styling" }}>Book frame styling</Link></Button></div>
              </div>
            ) : (
              <ul className="mt-8 grid gap-5 md:grid-cols-2">
                {results.map(({ product, reasons }, i) => (
                  <li key={product.id} className="grid grid-cols-[7rem_minmax(0,1fr)] gap-5 rounded-2xl border bg-card p-5 sm:grid-cols-[9rem_minmax(0,1fr)]">
                    <Link to="/eyewear/$slug" params={{ slug: product.slug }} className="relative aspect-square overflow-hidden rounded-xl bg-muted">
                      {product.images[0] && <img src={product.images[0]} alt={product.name} loading="lazy" className="size-full object-cover" />}
                      {product.is_sample && <SampleBadge className="absolute left-2 top-2" />}
                    </Link>
                    <div className="min-w-0">
                      {i === 0 && <p className="eyebrow">Best match</p>}
                      <h3 className="truncate text-lg font-semibold"><Link to="/eyewear/$slug" params={{ slug: product.slug }} className="hover:text-secondary">{product.name}</Link></h3>
                      <p className="text-sm font-medium">{formatKES(product.price_kes)}</p>
                      <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Why this frame</p>
                      <ul className="mt-1 space-y-1 text-sm">{reasons.map((r) => <li key={r} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" />{r}</li>)}</ul>
                      <Button asChild variant="link" className="mt-2 h-auto p-0 text-secondary"><Link to="/try-on" search={{ frame: product.slug }}><ScanFace className="size-4" /> Try it on</Link></Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-8"><AdviceNote>These are styling suggestions based on common guidance about face shapes. The best test is trying a frame on, and our team will check the fit for your prescription in store.</AdviceNote></div>
          </div>
        )}
      </div>
    </>
  );
}
