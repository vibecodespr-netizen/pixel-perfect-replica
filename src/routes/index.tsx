import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, CalendarCheck, FileUp, Glasses, MapPin, ScanFace, Sparkles } from "lucide-react";
import boutique from "@/assets/boutique.webp.asset.json";
import exam from "@/assets/exam.webp.asset.json";
import hero from "@/assets/hero.webp.asset.json";
import lenses from "@/assets/lenses.webp.asset.json";
import { ProductCard, SampleNotice } from "@/components/site/ProductCard";
import { SiteShell } from "@/components/site/SiteShell";
import { Button } from "@/components/ui/button";
import { useSite } from "@/hooks/use-site";
import { formatDate } from "@/lib/format";
import { getBlogPosts, getProducts } from "@/lib/public.functions";
import { normalizeImageUrl, handleImageError } from "@/lib/image-normalizer";
import { safePublicQuery } from "@/lib/site-fallback";

export const Route = createFileRoute("/")({
  loader: async () => {
    const [featured, posts] = await Promise.all([
      safePublicQuery(() => getProducts({ data: { featured: true, pageSize: 4 } }), { products: [], total: 0, page: 1, pageSize: 4 }),
      safePublicQuery(() => getBlogPosts(), []),
    ]);
    return { featured: featured.products, posts: posts.slice(0, 3) };
  },
  head: () => ({
    meta: [
      { title: "DEW OPTICALS — Premium Eyewear & Eye Care in Nairobi and Thika" },
      { name: "description", content: "Clarity in Every Detail. Shop premium eyeglasses and sunglasses in KES, book a professional eye examination, and find the right lenses with DEW OPTICALS." },
      { property: "og:title", content: "DEW OPTICALS — Clarity in Every Detail" },
      { property: "og:description", content: "Premium eyewear. Professional eye care. Exceptional convenience — in Nairobi and Thika." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const TOOLS = [
  { to: "/frame-finder", icon: Sparkles, title: "Frame Finder", text: "Answer four questions and see frames chosen for your face shape, with the reasons behind every suggestion." },
  { to: "/try-on", icon: ScanFace, title: "Virtual Try-On", text: "Use your camera or a photo to see how a frame sits on your face before you visit." },
  { to: "/lens-guide", icon: Glasses, title: "Lens Guide", text: "Compare single vision, progressive, blue-light and photochromic lenses in plain language." },
] as const;

function Index() {
  const { featured, posts } = Route.useLoaderData();
  const { categories, services, branches, settings } = useSite();
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Optician", name: "DEW OPTICALS", slogan: "Clarity in Every Detail.",
    ...(settings.phone ? { telephone: settings.phone } : {}), ...(settings.email ? { email: settings.email } : {}),
    areaServed: ["Nairobi", "Thika"], currenciesAccepted: "KES",
    sameAs: [settings.facebook_url, settings.youtube_url, settings.tiktok_url, settings.instagram_url].filter(Boolean),
  };
  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <section className="dark relative overflow-hidden bg-background text-foreground">
        <div className="container-page grid items-center gap-10 py-14 md:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-24">
          <div className="rise-in">
            <p className="eyebrow !text-primary">Nairobi · Thika</p>
            <h1 className="mt-5 text-5xl font-extrabold leading-[1.02] sm:text-6xl lg:text-7xl">Clarity in<br />Every Detail.</h1>
            <p className="mt-6 max-w-md text-lg text-muted-foreground">Premium eyewear. Professional eye care. Exceptional convenience.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-13 rounded-full px-7 text-base"><Link to="/book"><CalendarCheck className="size-5" /> Book an eye exam</Link></Button>
              <Button asChild size="lg" variant="outline" className="h-13 rounded-full px-7 text-base"><Link to="/eyewear">Shop eyewear <ArrowRight className="size-5" /></Link></Button>
            </div>
            <dl className="mt-12 grid max-w-md grid-cols-3 gap-6 border-t pt-8 text-sm">
              <div><dt className="text-muted-foreground">Pay in</dt><dd className="mt-1 text-lg font-semibold">KES</dd></div>
              <div><dt className="text-muted-foreground">Branches</dt><dd className="mt-1 text-lg font-semibold">{branches.map((b) => b.town).join(" · ") || "Kenya"}</dd></div>
              <div><dt className="text-muted-foreground">Collect</dt><dd className="mt-1 text-lg font-semibold">In store or delivered</dd></div>
            </dl>
          </div>
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="aspect-[4/5] overflow-hidden rounded-[2rem] bg-muted">
              <img src={normalizeImageUrl(hero.url)} onError={handleImageError} alt="Woman wearing round tortoiseshell eyeglasses" width={1120} height={1400} fetchPriority="high" className="size-full object-cover" />
            </div>
            <Link to="/frame-finder" className="absolute -bottom-5 left-4 flex items-center gap-3 rounded-2xl bg-pearl p-4 pr-5 text-navy shadow-soft transition-transform hover:-translate-y-0.5 sm:-left-6">
              <span className="grid size-11 place-items-center rounded-full bg-navy text-pearl"><Sparkles className="size-5" /></span>
              <span className="text-sm leading-tight"><strong className="block font-semibold">Find your frame</strong>4 questions, under a minute</span>
              <ArrowUpRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="container-page py-16 md:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="eyebrow">Shop by category</p><h2 className="mt-3 text-3xl font-bold md:text-4xl">Eyewear for how you live</h2></div>
          <Link to="/eyewear" className="inline-flex items-center gap-1 font-semibold text-secondary underline-offset-4 hover:underline">View all <ArrowRight className="size-4" /></Link>
        </div>
        <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {categories.map((c, i) => (
            <li key={c.id}>
              <Link to="/eyewear" search={{ category: c.slug }} className="group flex h-full flex-col justify-between rounded-2xl border bg-card p-6 transition-colors hover:border-secondary">
                <span className="text-sm font-semibold text-muted-foreground">0{i + 1}</span>
                <span className="mt-10">
                  <span className="flex items-center justify-between text-lg font-semibold">{c.name}<ArrowUpRight className="size-5 text-secondary transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></span>
                  {c.description && <span className="mt-2 block text-sm text-muted-foreground">{c.description}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {featured.length > 0 && (
        <section className="border-y bg-card">
          <div className="container-page py-16 md:py-24">
            <p className="eyebrow">Featured frames</p>
            <h2 className="mt-3 text-3xl font-bold md:text-4xl">Selected by our team</h2>
            <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
              {featured.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
            {featured.some((p) => p.is_sample) && <div className="mt-10"><SampleNotice /></div>}
          </div>
        </section>
      )}

      <section className="container-page grid items-center gap-12 py-16 md:py-24 lg:grid-cols-2">
        <div className="overflow-hidden rounded-[2rem] bg-muted"><img src={normalizeImageUrl(exam.url)} onError={handleImageError} alt="Optometrist examining a patient's eyes" width={1400} height={1050} loading="lazy" className="aspect-[4/3] size-full object-cover" /></div>
        <div>
          <p className="eyebrow">Professional eye care</p>
          <h2 className="mt-3 text-3xl font-bold md:text-4xl">Care that starts with a proper examination</h2>
          <ul className="mt-8 divide-y border-y">
            {services.map((s) => (
              <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-4">
                <span className="min-w-0"><span className="block font-semibold">{s.name}</span><span className="block text-sm text-muted-foreground">{s.duration_minutes} minutes</span></span>
                <Button asChild variant="ghost" size="sm" className="shrink-0 text-secondary"><Link to="/book" search={{ service: s.slug }}>Book <ArrowRight className="size-4" /></Link></Button>
              </li>
            ))}
          </ul>
          <Button asChild size="lg" className="mt-8 rounded-full px-7"><Link to="/services">Explore eye care</Link></Button>
        </div>
      </section>

      <section className="dark bg-background text-foreground">
        <div className="container-page py-16 md:py-24">
          <p className="eyebrow !text-primary">Smart tools</p>
          <h2 className="mt-3 max-w-2xl text-3xl font-bold md:text-4xl">Choose with confidence before you visit</h2>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {TOOLS.map((t) => (
              <Link key={t.to} to={t.to} className="group flex flex-col rounded-2xl border bg-card p-7 transition-colors hover:border-primary">
                <t.icon className="size-8 text-primary" />
                <h3 className="mt-8 text-xl font-semibold">{t.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{t.text}</p>
                <span className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-primary">Open <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page grid gap-5 py-16 md:py-24 lg:grid-cols-2">
        <div className="relative overflow-hidden rounded-[2rem] bg-secondary p-8 text-secondary-foreground md:p-12">
          <FileUp className="size-9" />
          <h2 className="mt-8 text-3xl font-bold">Already have a prescription?</h2>
          <p className="mt-3 max-w-md opacity-90">Upload a photo or PDF and our team will send you a quotation for lenses and frames.</p>
          <Button asChild size="lg" className="mt-8 rounded-full bg-pearl px-7 text-navy hover:bg-pearl/90"><Link to="/prescription">Upload prescription</Link></Button>
        </div>
        <div className="relative min-h-72 overflow-hidden rounded-[2rem] bg-muted">
          <img src={normalizeImageUrl(lenses.url)} onError={handleImageError} alt="Two spectacle lenses with an anti-reflective coating" width={1400} height={1050} loading="lazy" className="absolute inset-0 size-full object-cover" />
          <div className="dark absolute inset-x-4 bottom-4 rounded-2xl bg-background/90 p-6 text-foreground backdrop-blur">
            <h2 className="text-xl font-semibold">Not sure which lenses you need?</h2>
            <Link to="/lens-guide" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary">Compare lens types <ArrowRight className="size-4" /></Link>
          </div>
        </div>
      </section>

      <section className="border-y bg-card">
        <div className="container-page grid items-center gap-12 py-16 md:py-24 lg:grid-cols-2">
          <div>
            <p className="eyebrow">Visit us</p>
            <h2 className="mt-3 text-3xl font-bold md:text-4xl">Two branches, one standard of care</h2>
            <ul className="mt-8 space-y-4">
              {branches.map((b) => (
                <li key={b.id} className="flex items-start gap-4 rounded-2xl border p-5">
                  <MapPin className="mt-0.5 size-5 shrink-0 text-secondary" />
                  <div className="min-w-0"><h3 className="font-semibold">{b.name}</h3><p className="text-sm text-muted-foreground">{b.address ?? `${b.town}, Kenya`}</p></div>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="rounded-full px-7"><Link to="/locations">Branch details</Link></Button>
              <Button asChild size="lg" variant="outline" className="rounded-full px-7"><Link to="/contact">Contact us</Link></Button>
            </div>
          </div>
          <div className="overflow-hidden rounded-[2rem] bg-muted"><img src={normalizeImageUrl(boutique.url)} onError={handleImageError} alt="Customer trying on frames in an optical boutique" width={1400} height={1050} loading="lazy" className="aspect-[4/3] size-full object-cover" /></div>
        </div>
      </section>

      {posts.length > 0 && (
        <section className="container-page py-16 md:py-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><p className="eyebrow">Eye health</p><h2 className="mt-3 text-3xl font-bold md:text-4xl">From our blog</h2></div>
            <Link to="/blog" className="inline-flex items-center gap-1 font-semibold text-secondary underline-offset-4 hover:underline">All articles <ArrowRight className="size-4" /></Link>
          </div>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {posts.map((post) => (
              <Link key={post.id} to="/blog/$slug" params={{ slug: post.slug }} className="group">
                <div className="aspect-[16/10] overflow-hidden rounded-2xl bg-muted"><img src={normalizeImageUrl(post.cover_image)} onError={handleImageError} alt="" loading="lazy" className="size-full object-cover transition-transform duration-700 group-hover:scale-105" /></div>
                <p className="mt-4 text-sm text-muted-foreground">{formatDate(post.published_at)}</p>
                <h3 className="mt-1 text-xl font-semibold group-hover:text-secondary">{post.title}</h3>
                {post.excerpt && <p className="mt-2 text-sm text-muted-foreground">{post.excerpt}</p>}
              </Link>
            ))}
          </div>
        </section>
      )}
    </SiteShell>
  );
}
