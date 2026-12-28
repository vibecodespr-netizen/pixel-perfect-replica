import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { OrdersPanel, PrescriptionsPanel, ProductsPanel, SettingsPanel, TeamPanel } from "@/components/admin/Panels";
import { ResourceManager } from "@/components/admin/ResourceManager";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/hooks/use-site";
import { RESOURCES, isResourceKey } from "@/lib/admin-resources";
import { sectionIsAdminOnly } from "./admin";

const CUSTOM: Record<string, { title: string; description: string }> = {
  settings: { title: "Settings", description: "Contact details, delivery fees, booking rules and social links shown on the website." },
  team: { title: "Staff accounts", description: "Who can sign in to this admin area, and with which role." },
};

export const Route = createFileRoute("/admin/$section")({
  loader: ({ params }) => {
    if (!isResourceKey(params.section) && !Object.hasOwn(CUSTOM, params.section)) throw notFound();
    return null;
  },
  notFoundComponent: () => (
    <div className="py-20 text-center"><h1 className="text-2xl font-bold">That admin page does not exist</h1><Button asChild className="mt-6"><Link to="/admin">Back to overview</Link></Button></div>
  ),
  errorComponent: () => <p role="alert" className="py-20 text-center">This page didn't load. Please refresh.</p>,
  component: Section,
});

function Section() {
  const { section } = Route.useParams();
  const account = useAccount();
  const meta = isResourceKey(section) ? RESOURCES[section] : CUSTOM[section];
  const blocked = sectionIsAdminOnly(section) && !account.data?.me.isAdmin;
  let body = <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">Only admins can open this page.</p>;
  if (!blocked) {
    if (section === "orders") body = <OrdersPanel />;
    else if (section === "products") body = <ProductsPanel />;
    else if (section === "prescriptions") body = <PrescriptionsPanel />;
    else if (section === "settings") body = <SettingsPanel />;
    else if (section === "team") body = <TeamPanel />;
    else if (isResourceKey(section)) body = <ResourceManager key={section} resourceKey={section} />;
  }
  return (
    <div>
      <h1 className="text-3xl font-bold">{meta?.title}</h1>
      <p className="mt-1 max-w-3xl text-muted-foreground">{meta?.description}</p>
      <div className="mt-6">{body}</div>
    </div>
  );
}
