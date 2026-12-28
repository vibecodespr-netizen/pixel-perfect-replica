import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Clock } from "lucide-react";
import exam from "@/assets/exam.webp.asset.json";
import { AdviceNote, PageHeader } from "@/components/site/SiteShell";
import { Button } from "@/components/ui/button";
import { useSite } from "@/hooks/use-site";
import { formatKES } from "@/lib/format";

export const Route = createFileRoute("/_site/services")({
  head: () => ({
    meta: [
      { title: "Eye Care Services — Eye Examinations & Contact Lens Fitting | DEW OPTICALS" },
      { name: "description", content: "Professional eye examinations, contact lens fitting, frame styling and repairs at DEW OPTICALS in Nairobi and Thika. Book online." },
      { property: "og:title", content: "Eye Care & Services | DEW OPTICALS" },
      { property: "og:description", content: "Professional eye examinations, contact lens fitting, frame styling and repairs in Nairobi and Thika." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Services,
});

const WHEN = [
  "Blurred or double vision, at any distance",
  "Frequent headaches or tired eyes after reading or screen work",
  "Difficulty seeing at night or while driving",
  "It has been two years or more since your last examination",
  "Diabetes, high blood pressure or a family history of eye disease",
];

function Services() {
  const { services } = useSite();
  return (
    <>
      <PageHeader eyebrow="Eye care" title="Professional care for every stage of sight" intro="From a routine examination to contact lens fitting and frame adjustments, our team looks after your vision with time and attention." />
      <div className="container-page py-12 md:py-16">
        <ul className="grid gap-5 md:grid-cols-2">
          {services.map((s) => (
            <li key={s.id} id={s.slug} className="flex scroll-mt-28 flex-col rounded-2xl border bg-card p-7">
              <p className="flex items-center gap-2 text-sm text-muted-foreground"><Clock className="size-4" /> {s.duration_minutes} minutes{s.price_kes !== null ? ` · ${formatKES(s.price_kes)}` : ""}</p>
              <h2 className="mt-3 text-2xl font-semibold">{s.name}</h2>
              {s.description && <p className="mt-3 flex-1 leading-relaxed text-muted-foreground">{s.description}</p>}
              <Button asChild className="mt-6 w-fit rounded-full px-6"><Link to="/book" search={{ service: s.slug }}>Book this <ArrowRight className="size-4" /></Link></Button>
            </li>
          ))}
        </ul>

        <section className="mt-16 grid items-center gap-12 lg:grid-cols-2">
          <div className="overflow-hidden rounded-[2rem] bg-muted"><img src={exam.url} alt="Optometrist examining a patient's eyes" width={1400} height={1050} loading="lazy" className="aspect-[4/3] size-full object-cover" /></div>
          <div>
            <p className="eyebrow">When to book</p>
            <h2 className="mt-3 text-3xl font-bold">Signs it is time for an eye examination</h2>
            <ul className="mt-6 space-y-3">
              {WHEN.map((w) => <li key={w} className="flex gap-3"><span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-secondary" />{w}</li>)}
            </ul>
            <p className="mt-6 rounded-xl border border-destructive/40 bg-card p-4 text-sm"><strong>Urgent symptoms:</strong> sudden loss of vision, flashes of light, a shadow across your sight or a painful red eye need same-day medical attention at a hospital or eye clinic.</p>
            <div className="mt-6"><AdviceNote /></div>
          </div>
        </section>
      </div>
    </>
  );
}
