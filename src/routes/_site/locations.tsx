import { Link, createFileRoute } from "@tanstack/react-router";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { PageHeader } from "@/components/site/SiteShell";
import { Button } from "@/components/ui/button";
import { useSite } from "@/hooks/use-site";
import { displayPhone, whatsappLink } from "@/lib/format";
import type { DayKey } from "@/lib/types";

export const Route = createFileRoute("/_site/locations")({
  head: () => ({
    meta: [
      { title: "Opticians in Nairobi and Thika — Branches | DEW OPTICALS" },
      { name: "description", content: "Find DEW OPTICALS in Nairobi and Thika. See addresses and opening hours, get directions and book an appointment at your nearest branch." },
      { property: "og:title", content: "Our branches | DEW OPTICALS" },
      { property: "og:description", content: "DEW OPTICALS branches in Nairobi and Thika." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Locations,
});

const DAYS: [DayKey, string][] = [["mon", "Monday"], ["tue", "Tuesday"], ["wed", "Wednesday"], ["thu", "Thursday"], ["fri", "Friday"], ["sat", "Saturday"], ["sun", "Sunday"]];

function Locations() {
  const { branches, settings } = useSite();
  return (
    <>
      <PageHeader eyebrow="Locations" title="Visit DEW OPTICALS" intro="Two branches serving Nairobi and Thika, with the same standard of care at each." />
      <div className="container-page grid gap-6 py-12 lg:grid-cols-2">
        {branches.map((b) => {
          const phone = b.phone ?? settings.phone;
          const wa = whatsappLink(b.whatsapp ?? settings.whatsapp, `Hello DEW OPTICALS ${b.town}`);
          const email = b.email ?? settings.email;
          return (
            <article key={b.id} id={b.slug} className="flex scroll-mt-28 flex-col rounded-[2rem] border bg-card p-7 md:p-9">
              <p className="eyebrow">{b.town}</p>
              <h2 className="mt-2 text-2xl font-bold">{b.name}</h2>
              <ul className="mt-6 space-y-4 text-sm">
                <li className="flex gap-3"><MapPin className="size-5 shrink-0 text-secondary" /><span>{b.address ?? <span className="text-muted-foreground">Address coming soon — call or WhatsApp us for directions.</span>}</span></li>
                {phone && <li className="flex gap-3"><Phone className="size-5 shrink-0 text-secondary" /><a href={`tel:${phone}`} className="hover:underline">{displayPhone(phone)}</a></li>}
                {email && <li className="flex gap-3"><Mail className="size-5 shrink-0 text-secondary" /><a href={`mailto:${email}`} className="hover:underline">{email}</a></li>}
                <li className="flex gap-3">
                  <Clock className="size-5 shrink-0 text-secondary" />
                  {b.hours_confirmed ? (
                    <dl className="grid flex-1 grid-cols-[auto_1fr] gap-x-6 gap-y-1">
                      {DAYS.map(([key, label]) => { const h = b.hours[key]; return <div key={key} className="contents"><dt className="text-muted-foreground">{label}</dt><dd>{h ? `${h[0]} – ${h[1]}` : "Closed"}</dd></div>; })}
                    </dl>
                  ) : <span className="text-muted-foreground">Opening hours coming soon — please call or WhatsApp before visiting.</span>}
                </li>
              </ul>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild className="rounded-full px-6"><Link to="/book" search={{ branch: b.slug }}>Book at this branch</Link></Button>
                {b.map_url && <Button asChild variant="outline" className="rounded-full px-6"><a href={b.map_url} target="_blank" rel="noopener noreferrer">Get directions</a></Button>}
                {wa && <Button asChild variant="outline" className="rounded-full px-6"><a href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle className="size-4" /> WhatsApp</a></Button>}
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
