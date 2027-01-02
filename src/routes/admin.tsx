import { Link, Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { ArrowLeft, Menu } from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccount, useSessionUser } from "@/hooks/use-site";
import { RESOURCES, isResourceKey } from "@/lib/admin-resources";

export const Route = createFileRoute("/admin")({
  beforeLoad: ({ context }: { context: { session?: { user: { id: string } } | null } }) => {
    if (!context.session) {
      throw redirect({ to: "/sign-in", search: { next: "/admin" } });
    }
  },
  component: AdminLayout,
  head: () => ({ meta: [{ title: "Admin | DEW OPTICALS" }, { name: "robots", content: "noindex, nofollow" }] }),
});

export const ADMIN_NAV: { group: string; items: { section: string; label: string }[] }[] = [
  { group: "Sales", items: [{ section: "orders", label: "Orders" }, { section: "payments", label: "Payments" }, { section: "promotions", label: "Promotions" }] },
  { group: "Catalogue", items: [{ section: "products", label: "Products" }, { section: "categories", label: "Categories" }, { section: "collections", label: "Collections" }, { section: "inventory", label: "Inventory" }] },
  { group: "Eye care", items: [{ section: "appointments", label: "Appointments" }, { section: "prescriptions", label: "Prescription quotes" }, { section: "services", label: "Services" }, { section: "staff", label: "Staff schedules" }, { section: "closures", label: "Closed days" }] },
  { group: "Customers", items: [{ section: "customers", label: "Customers" }, { section: "reviews", label: "Reviews" }, { section: "messages", label: "Messages" }] },
  { group: "Website", items: [{ section: "blog", label: "Blog" }, { section: "branches", label: "Branches" }, { section: "settings", label: "Settings" }] },
  { group: "Access", items: [{ section: "team", label: "Staff accounts" }, { section: "audit", label: "Audit log" }] },
];
const ADMIN_ONLY = new Set(["settings", "team"]);
export function sectionIsAdminOnly(section: string): boolean {
  return ADMIN_ONLY.has(section) || (isResourceKey(section) && RESOURCES[section].adminOnly);
}

function Nav({ isAdmin, onNavigate }: { isAdmin: boolean; onNavigate?: () => void }) {
  const link = "block rounded-lg px-3 py-2 text-sm text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground";
  const active = { className: "bg-sidebar-accent text-sidebar-accent-foreground font-semibold" };
  return (
    <nav aria-label="Admin" className="space-y-6">
      <Link to="/admin" activeOptions={{ exact: true }} activeProps={active} className={link} {...(onNavigate ? { onClick: onNavigate } : {})}>Overview</Link>
      {ADMIN_NAV.map((group) => {
        const items = group.items.filter((i) => isAdmin || !sectionIsAdminOnly(i.section));
        if (items.length === 0) return null;
        return (
          <div key={group.group}>
            <p className="px-3 text-xs font-semibold uppercase tracking-[0.16em] text-sidebar-foreground/50">{group.group}</p>
            <div className="mt-2 space-y-0.5">
              {items.map((i) => <Link key={i.section} to="/admin/$section" params={{ section: i.section }} activeProps={active} className={link} {...(onNavigate ? { onClick: onNavigate } : {})}>{i.label}</Link>)}
            </div>
          </div>
        );
      })}
    </nav>
  );
}

function AdminLayout() {
  const { user, isPending } = useSessionUser();
  const account = useAccount();
  const [open, setOpen] = useState(false);
  const me = account.data?.me;

  if (isPending) {
    return <div className="grid min-h-screen place-items-center p-8"><Skeleton className="h-40 w-full max-w-md rounded-2xl" /></div>;
  }
  if (!user) {
    return (
      <div className="grid min-h-screen place-items-center p-8 text-center">
        <div className="max-w-md">
          <Logo className="justify-center" />
          <h1 className="mt-8 text-2xl font-bold">Staff sign-in required</h1>
          <p className="mt-3 text-muted-foreground">Sign in with your staff account to open the DEW OPTICALS admin area.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button asChild><Link to="/sign-in" search={{ next: "/admin" }}>Sign in</Link></Button>
            <Button asChild variant="outline"><Link to="/">Back to the website</Link></Button>
          </div>
        </div>
      </div>
    );
  }
  if (account.isLoading || (!account.data && !account.isError)) {
    return <div className="grid min-h-screen place-items-center p-8"><Skeleton className="h-40 w-full max-w-md rounded-2xl" /></div>;
  }
  if (!me?.isStaff) {
    return (
      <div className="grid min-h-screen place-items-center p-8 text-center">
        <div className="max-w-md">
          <Logo className="justify-center" />
          <h1 className="mt-8 text-2xl font-bold">This area is for DEW OPTICALS staff</h1>
          <p className="mt-3 text-muted-foreground">{account.isError ? "We could not check your access. Please refresh the page, or sign in again if your session expired." : `You are signed in as ${user?.email ?? "a customer"}, which does not have staff access. Ask an admin to invite this email.`}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button asChild variant="outline"><Link to="/">Back to the website</Link></Button>
            <Button asChild><Link to="/account">My account</Link></Button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="hidden bg-sidebar p-5 text-sidebar-foreground lg:block">
        <div className="sticky top-5">
          <div className="dark"><Logo className="text-foreground" /></div>
          <div className="mt-8 max-h-[calc(100vh-10rem)] overflow-y-auto pr-1"><Nav isAdmin={me.isAdmin} /></div>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background/90 px-4 backdrop-blur md:px-8">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild><Button variant="ghost" size="icon" aria-label="Open admin menu" className="lg:hidden"><Menu className="size-5" /></Button></SheetTrigger>
            <SheetContent side="left" className="w-72 overflow-y-auto border-0 bg-sidebar p-5 text-sidebar-foreground">
              <SheetTitle className="sr-only">Admin menu</SheetTitle>
              <Nav isAdmin={me.isAdmin} onNavigate={() => setOpen(false)} />
            </SheetContent>
          </Sheet>
          <p className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{user?.email} · <span className="font-medium text-foreground">{me.isAdmin ? "Admin" : "Staff"}</span></p>
          <Button asChild variant="ghost" size="sm"><Link to="/"><ArrowLeft className="size-4" /> Website</Link></Button>
        </header>
        <main className="p-4 md:p-8"><Outlet /></main>
      </div>
    </div>
  );
}
