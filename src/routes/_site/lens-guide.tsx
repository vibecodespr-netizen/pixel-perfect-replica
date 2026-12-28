import { Link, createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import lensesImg from "@/assets/lenses.webp.asset.json";
import { AdviceNote, PageHeader } from "@/components/site/SiteShell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { LENSES, NEEDS, suggestLenses } from "@/lib/lens-data";

export const Route = createFileRoute("/_site/lens-guide")({
  head: () => ({
    meta: [
      { title: "Lens Guide — Compare Progressive, Blue-Light & Photochromic Lenses | DEW OPTICALS" },
      { name: "description", content: "Compare single vision, progressive, blue-light, photochromic and high-index lenses in plain language, and see which suit the way you use your eyes." },
      { property: "og:title", content: "Lens Guide | DEW OPTICALS" },
      { property: "og:description", content: "Plain-language comparison of lens types, with suggestions based on how you use your eyes." },
      { property: "og:type", content: "article" }, { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LensGuide,
});

function LensGuide() {
  const [needs, setNeeds] = useState<string[]>([]);
  const suggestions = suggestLenses(needs);
  return (
    <>
      <PageHeader eyebrow="Lens guide" title="Find the right lenses for how you see" intro="Frames get the attention, but lenses do the work. Tell us how you use your eyes and compare the options." />
      <div className="container-page py-12 md:py-16">
        <section className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div>
            <h2 className="text-2xl font-bold">Lens comparison assistant</h2>
            <p className="mt-2 text-muted-foreground">Tick everything that applies to you.</p>
            <fieldset className="mt-6 space-y-3">
              <legend className="sr-only">Your needs</legend>
              {NEEDS.map((n) => (
                <Label key={n.id} htmlFor={`need-${n.id}`} className="flex cursor-pointer items-center gap-3 rounded-xl border bg-card p-4 font-normal has-[:checked]:border-secondary">
                  <Checkbox id={`need-${n.id}`} checked={needs.includes(n.id)} onCheckedChange={(v) => setNeeds((prev) => (v === true ? [...prev, n.id] : prev.filter((x) => x !== n.id)))} />
                  {n.label}
                </Label>
              ))}
            </fieldset>
          </div>
          <div aria-live="polite">
            <h2 className="text-2xl font-bold">Worth discussing with our team</h2>
            {suggestions.length === 0 ? (
              <div className="mt-6 overflow-hidden rounded-2xl border bg-card">
                <img src={lensesImg.url} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" />
                <p className="p-6 text-muted-foreground">Your suggestions appear here as you tick the boxes, each with the reason it was chosen.</p>
              </div>
            ) : (
              <ul className="mt-6 space-y-4">
                {suggestions.map(({ lens, reasons }) => (
                  <li key={lens.id} className="rounded-2xl border bg-card p-6">
                    <p className="eyebrow">{lens.kind === "design" ? "Lens design" : "Add-on"}</p>
                    <h3 className="mt-1 text-xl font-semibold">{lens.name}</h3>
                    <p className="mt-2 text-muted-foreground">{lens.summary}</p>
                    <p className="mt-3 text-sm"><strong className="font-semibold">Why we suggest it:</strong> because {reasons.join(", and ")}.</p>
                    <p className="mt-1 text-sm text-muted-foreground"><strong className="font-semibold text-foreground">Keep in mind:</strong> {lens.consider}</p>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-6"><AdviceNote>These suggestions are a starting point for a conversation. Your prescription and an examination decide which lenses are right for you.</AdviceNote></div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="lg" className="rounded-full px-7"><Link to="/book">Book an eye exam</Link></Button>
              <Button asChild size="lg" variant="outline" className="rounded-full px-7"><Link to="/prescription">Get a lens quotation</Link></Button>
            </div>
          </div>
        </section>

        <section className="mt-20">
          <h2 className="text-2xl font-bold">Compare all lens types</h2>
          <div className="mt-6 overflow-x-auto rounded-2xl border bg-card">
            <table className="w-full min-w-[46rem] text-left text-sm">
              <caption className="sr-only">Comparison of lens types</caption>
              <thead className="border-b bg-muted/60 text-xs uppercase tracking-wider text-muted-foreground">
                <tr><th scope="col" className="p-4">Lens</th><th scope="col" className="p-4">What it does</th><th scope="col" className="p-4">Best for</th><th scope="col" className="p-4">Keep in mind</th></tr>
              </thead>
              <tbody className="divide-y">
                {LENSES.map((l) => (
                  <tr key={l.id} className="align-top">
                    <th scope="row" className="p-4 font-semibold">{l.name}</th><td className="p-4 text-muted-foreground">{l.summary}</td><td className="p-4">{l.bestFor}</td><td className="p-4 text-muted-foreground">{l.consider}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">Lens prices depend on your prescription and the options you choose. Upload your prescription for a quotation.</p>
        </section>
      </div>
    </>
  );
}
