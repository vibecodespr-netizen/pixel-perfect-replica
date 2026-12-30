import { Link, useNavigate } from "@tanstack/react-router";
import { Contrast, Facebook, Heart, Instagram, Mail, Menu, MessageCircle, Phone, Search, ShoppingBag, Youtube } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useSite } from "@/hooks/use-site";
import { useCart } from "@/lib/cart";
import { displayPhone, whatsappLink } from "@/lib/format";
import { AccountMenu } from "./AuthButtons";
import { Logo } from "./Logo";

const NAV = [
  { to: "/eyewear", label: "Eyewear" },
  { to: "/try-on", label: "Virtual Try-On" },
  { to: "/frame-finder", label: "Frame Finder" },
  { to: "/services", label: "Eye Care" },
  { to: "/lens-guide", label: "Lens Guide" },
  { to: "/locations", label: "Locations" },
  { to: "/blog", label: "Blog" },
] as const;

function SearchBox({ onDone }: { onDone?: () => void }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void navigate({ to: "/eyewear", search: q.trim() ? { q: q.trim() } : {} });
    onDone?.();
  };
  return (
    <form onSubmit={submit} role="search" className="flex gap-2">
      <label htmlFor="site-search" className="sr-only">Search eyewear</label>
      <Input id="site-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search frames, brands…" maxLength={60} />
      <Button type="submit" size="icon" aria-label="Search"><Search className="size-4" /></Button>
    </form>
  );
}

function Header() {
  const items = useCart();
  const count = items.reduce((n, i) => n + i.quantity, 0);
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
      <div className="container-page flex h-16 items-center gap-4 lg:h-20">
        <Link to="/" aria-label="DEW OPTICALS home" className="shrink-0"><Logo /></Link>
        <nav aria-label="Main" className="ml-6 hidden items-center gap-6 xl:flex">
          {NAV.map((item) => (
            <Link key={item.to} to={item.to} className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground" activeProps={{ className: "text-foreground" }}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
          <Popover open={searchOpen} onOpenChange={setSearchOpen}>
            <PopoverTrigger asChild><Button variant="ghost" size="icon" aria-label="Search" className="hidden sm:inline-flex"><Search className="size-5" /></Button></PopoverTrigger>
            <PopoverContent align="end" className="w-80"><SearchBox onDone={() => setSearchOpen(false)} /></PopoverContent>
          </Popover>
          <Button asChild variant="ghost" size="icon" className="hidden sm:inline-flex"><Link to="/wishlist" aria-label="Wishlist"><Heart className="size-5" /></Link></Button>
          <AccountMenu />
          <Button asChild variant="ghost" size="icon" className="relative">
            <Link to="/cart" aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`}>
              <ShoppingBag className="size-5" />
              {count > 0 && <span className="absolute -right-0.5 -top-0.5 grid size-5 place-items-center rounded-full bg-secondary text-[0.65rem] font-bold text-secondary-foreground">{count}</span>}
            </Link>
          </Button>
          <Button asChild className="ml-2 hidden rounded-full md:inline-flex"><Link to="/book">Book an eye exam</Link></Button>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild><Button variant="ghost" size="icon" aria-label="Open menu" className="xl:hidden"><Menu className="size-5" /></Button></SheetTrigger>
            <SheetContent side="right" className="w-[88vw] max-w-sm overflow-y-auto p-6">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <Logo />
              <div className="mt-6"><SearchBox onDone={() => setOpen(false)} /></div>
              <nav aria-label="Mobile" className="mt-6 flex flex-col">
                {[...NAV, { to: "/prescription", label: "Upload a prescription" }, { to: "/track", label: "Track an order" }, { to: "/wishlist", label: "Wishlist" }, { to: "/about", label: "About us" }, { to: "/contact", label: "Contact" }].map((item) => (
                  <Link key={item.to} to={item.to} onClick={() => setOpen(false)} className="border-b py-3.5 text-base font-medium">{item.label}</Link>
                ))}
              </nav>
              <Button asChild size="lg" className="mt-6 w-full rounded-full"><Link to="/book" onClick={() => setOpen(false)}>Book an eye exam</Link></Button>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

function ContrastToggle() {
  const [on, setOn] = useState(false);
  useEffect(() => { setOn(document.documentElement.classList.contains("hc")); }, []);
  const toggle = () => {
    const next = !on;
    setOn(next);
    document.documentElement.classList.toggle("hc", next);
    try { window.localStorage.setItem("dew-contrast", next ? "1" : "0"); } catch { /* ignore */ }
  };
  return (
    <button type="button" onClick={toggle} aria-pressed={on} className="inline-flex items-center gap-2 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
      <Contrast className="size-4" /> High contrast: {on ? "on" : "off"}
    </button>
  );
}

function Footer() {
  const { settings, branches } = useSite();
  const socials = [
    { url: settings.facebook_url, label: "Facebook", icon: <Facebook className="size-5" /> },
    { url: settings.instagram_url, label: "Instagram", icon: <Instagram className="size-5" /> },
    { url: settings.youtube_url, label: "YouTube", icon: <Youtube className="size-5" /> },
    { url: settings.tiktok_url, label: "TikTok", icon: <span className="text-xs font-bold">TikTok</span> },
  ].filter((s) => s.url);
  const wa = whatsappLink(settings.whatsapp);
  return (
    <footer className="dark bg-background text-foreground">
      <div className="container-page grid gap-10 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-muted-foreground">Clarity in Every Detail. Premium eyewear, professional eye care and exceptional convenience in Nairobi and Thika.</p>
          {socials.length > 0 && (
            <div className="mt-6 flex gap-2">
              {socials.map((s) => (
                <a key={s.label} href={s.url ?? "#"} target="_blank" rel="noopener noreferrer" aria-label={`DEW OPTICALS on ${s.label}`} className="grid h-10 min-w-10 place-items-center rounded-full border px-2 text-muted-foreground transition-colors hover:border-primary hover:text-primary">{s.icon}</a>
              ))}
            </div>
          )}
        </div>
        <FooterColumn title="Shop">
          <Link to="/eyewear">All eyewear</Link>
          <Link to="/try-on">Virtual Try-On</Link>
          <Link to="/frame-finder">Frame Finder</Link>
          <Link to="/lens-guide">Lens Guide</Link>
          <Link to="/track">Track an order</Link>
        </FooterColumn>
        <FooterColumn title="Eye care">
          <Link to="/book">Book an appointment</Link>
          <Link to="/services">Services</Link>
          <Link to="/prescription">Upload a prescription</Link>
          <Link to="/blog">Eye health blog</Link>
          <Link to="/about">About us</Link>
        </FooterColumn>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-[0.16em]">Visit & contact</h2>
          <ul className="mt-5 space-y-3 text-sm text-muted-foreground">
            {branches.map((b) => (
              <li key={b.id}><Link to="/locations" className="hover:text-foreground">{b.name}{b.address ? ` — ${b.address}` : ""}</Link></li>
            ))}
            {settings.phone && <li><a href={`tel:${settings.phone}`} className="inline-flex items-center gap-2 hover:text-foreground"><Phone className="size-4" /> {displayPhone(settings.phone)}</a></li>}
            {wa && <li><a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-foreground"><MessageCircle className="size-4" /> WhatsApp us</a></li>}
            {settings.email && <li><a href={`mailto:${settings.email}`} className="inline-flex items-center gap-2 hover:text-foreground"><Mail className="size-4" /> {settings.email}</a></li>}
            <li><Link to="/contact" className="hover:text-foreground">Send us a message</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t">
        <div className="container-page flex flex-col gap-3 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} DEW OPTICALS. All rights reserved.</p>
          <ContrastToggle />
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="text-sm font-semibold uppercase tracking-[0.16em]">{title}</h2>
      <div className="mt-5 flex flex-col gap-3 text-sm text-muted-foreground [&>a]:w-fit [&>a:hover]:text-foreground">{children}</div>
    </div>
  );
}

export function SiteShell({ children }: { children: ReactNode }) {
  const { settings, siteUnavailable } = useSite();
  const wa = whatsappLink(settings.whatsapp, "Hello DEW OPTICALS, I have a question.");
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">Skip to content</a>
      {siteUnavailable && (
        <p role="status" className="bg-muted px-4 py-2 text-center text-sm text-foreground">
          Some store information is temporarily unavailable. Call or WhatsApp us and we will help.
        </p>
      )}
      {settings.announcement && <p className="bg-secondary px-4 py-2 text-center text-sm font-medium text-secondary-foreground">{settings.announcement}</p>}
      <Header />
      <main id="main" className="flex-1">{children}</main>
      <Footer />
      {wa && (
        <a href={wa} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp" className="fixed bottom-5 right-5 z-30 inline-flex h-14 items-center gap-2 rounded-full bg-secondary px-5 font-semibold text-secondary-foreground shadow-soft transition-transform hover:-translate-y-0.5">
          <MessageCircle className="size-5" /> <span className="hidden sm:inline">WhatsApp</span>
        </a>
      )}
    </div>
  );
}

export function PageHeader({ eyebrow, title, intro, children }: { eyebrow?: string | undefined; title: string; intro?: string | undefined; children?: ReactNode | undefined }) {
  return (
    <section className="border-b bg-card">
      <div className="container-page py-12 md:py-16">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-3 max-w-3xl text-4xl font-bold md:text-5xl">{title}</h1>
        {intro && <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{intro}</p>}
        {children}
      </div>
    </section>
  );
}

/** Marks general information as education rather than clinical advice. */
export function AdviceNote({ children }: { children?: ReactNode | undefined }) {
  return (
    <p className="rounded-xl border border-secondary/30 bg-accent/60 p-4 text-sm leading-relaxed">
      <strong className="font-semibold">Educational guidance, not clinical advice.</strong>{" "}
      {children ?? "This information is general. Only an examination by a qualified eye-care professional can assess your eyes and prescribe for you."}
    </p>
  );
}
