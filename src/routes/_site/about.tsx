import { Link, createFileRoute } from "@tanstack/react-router";
import { Eye, Gem, HeartHandshake } from "lucide-react";
import boutique from "@/assets/boutique.webp.asset.json";
import { PageHeader } from "@/components/site/SiteShell";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_site/about")({
  head: () => ({
    meta: [
      { title: "About DEW OPTICALS — Premium Eyewear & Eye Care in Kenya" },
      { name: "description", content: "DEW OPTICALS brings together premium eyewear, professional eye care and convenient service for customers in Nairobi and Thika." },
      { property: "og:title", content: "About DEW OPTICALS" },
      { property: "og:description", content: "Premium eyewear. Professional eye care. Exceptional convenience." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: About,
});

const VALUES = [
  { icon: Gem, title: "Premium eyewear", text: "Frames and lenses chosen for quality, comfort and lasting style, for everyday wear, screens and sun." },
  { icon: Eye, title: "Professional eye care", text: "Eye examinations and contact lens fitting carried out with time, attention and clear explanations." },
  { icon: HeartHandshake, title: "Exceptional convenience", text: "Book, shop, reserve in store and send your prescription online, then visit us in Nairobi or Thika." },
];

function About() {
  return (
    <>
      <PageHeader eyebrow="About us" title="Clarity in Every Detail." intro="DEW OPTICALS is an optical practice and eyewear retailer serving Nairobi and Thika. We believe good vision deserves both careful clinical attention and beautifully made eyewear." />
      <div className="container-page py-12 md:py-16">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div className="overflow-hidden rounded-[2rem] bg-muted"><img src={boutique.url} alt="Customer trying on frames in an optical boutique" width={1400} height={1050} className="aspect-[4/3] size-full object-cover" /></div>
          <div>
            <h2 className="text-3xl font-bold">Your vision. Our priority.</h2>
            <p className="mt-5 leading-relaxed text-muted-foreground">Every pair of glasses starts with understanding how you see and how you live. We take the time to examine your eyes properly, explain your options in plain language and help you choose frames you will enjoy wearing.</p>
            <p className="mt-4 leading-relaxed text-muted-foreground">This website brings that same care online: browse eyewear priced in Kenyan Shillings, try frames virtually, book an appointment in a few taps and reach our team on WhatsApp whenever you need us.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="rounded-full px-7"><Link to="/book">Book an eye exam</Link></Button>
              <Button asChild size="lg" variant="outline" className="rounded-full px-7"><Link to="/locations">Find a branch</Link></Button>
            </div>
          </div>
        </div>
        <ul className="mt-16 grid gap-5 md:grid-cols-3">
          {VALUES.map((v) => (
            <li key={v.title} className="rounded-2xl border bg-card p-7"><v.icon className="size-8 text-secondary" /><h3 className="mt-6 text-xl font-semibold">{v.title}</h3><p className="mt-2 text-muted-foreground">{v.text}</p></li>
          ))}
        </ul>
      </div>
    </>
  );
}
