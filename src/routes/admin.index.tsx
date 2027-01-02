import { Link, createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccount } from "@/hooks/use-site";
import { formatKES } from "@/lib/format";
import { adminRemoveSamples, getOverview } from "@/lib/private.functions";

export const Route = createFileRoute("/admin/")({ component: Overview });

function Stat({ label, value, to }: { label: string; value: string | number; to: string }) {
  return (
    <Link to="/admin/$section" params={{ section: to }} className="rounded-xl border bg-card p-5 transition-colors hover:border-secondary">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 text-3xl font-bold">{value}</p>
    </Link>
  );
}

function Overview() {
  const queryClient = useQueryClient();
  const account = useAccount();
  const load = useServerFn(getOverview);
  const removeSamples = useServerFn(adminRemoveSamples);
  const overview = useQuery({ queryKey: ["admin", "overview"], queryFn: () => load(), retry: false });
  const samples = useMutation({
    mutationFn: () => removeSamples(),
    onSuccess: (r) => { if (r.ok) toast.success(r.message); else toast.error(r.message); void queryClient.invalidateQueries({ queryKey: ["admin"] }); },
    onError: () => toast.error("We could not remove the samples."),
  });
  const d = overview.data as (typeof overview.data & { sample_blog_posts?: number }) | undefined;
  const hasSamples = !!d && ((d.sample_products ?? 0) > 0 || (d.sample_blog_posts ?? 0) > 0);
  return (
    <div>
      <h1 className="text-3xl font-bold">Overview</h1>
      <p className="mt-1 text-muted-foreground">How the shop and clinic are doing, and what needs attention.</p>
      {overview.isLoading ? <Skeleton className="mt-8 h-64 rounded-xl" />
        : overview.isError || !d ? <p role="alert" className="mt-8 rounded-xl border bg-card p-8 text-center">We could not load the overview. Please refresh the page.</p>
        : (
          <>
            {hasSamples && account.data?.me.isAdmin && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-warning/50 bg-card p-5">
                <p className="max-w-2xl text-sm"><strong>{d.sample_products ?? 8} sample products</strong> and <strong>{d.sample_blog_posts ?? 3} sample blog articles</strong> are in the site so you can try everything out. They are labelled “Sample” for visitors. Add your real catalogue, then remove all sample content in one click.</p>
                <AlertDialog>
                  <AlertDialogTrigger asChild><Button variant="outline" disabled={samples.isPending}>{samples.isPending ? "Removing…" : "Remove sample content"}</Button></AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader><AlertDialogTitle>Remove all sample products and articles?</AlertDialogTitle><AlertDialogDescription>Sample products that were part of a test order are hidden instead of deleted; sample articles are deleted. This cannot be undone.</AlertDialogDescription></AlertDialogHeader>
                    <AlertDialogFooter><AlertDialogCancel>Keep samples</AlertDialogCancel><AlertDialogAction onClick={() => samples.mutate()}>Remove samples</AlertDialogAction></AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            )}
            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Stat label="Sales, last 30 days" value={formatKES(d.revenue_30d)} to="orders" />
              <Stat label="Orders, last 30 days" value={d.orders_30d} to="orders" />
              <Stat label="Orders in progress" value={d.open_orders} to="orders" />
              <Stat label="Upcoming appointments" value={d.upcoming_appointments} to="appointments" />
              <Stat label="Colours low on stock (2 or fewer)" value={d.low_stock} to="inventory" />
              <Stat label="Prescriptions awaiting a quote" value={d.new_prescriptions} to="prescriptions" />
              <Stat label="Unhandled messages" value={d.new_messages} to="messages" />
              <Stat label="Reviews awaiting approval" value={d.pending_reviews} to="reviews" />
            </div>
            <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <section className="rounded-xl border bg-card p-6">
                <h2 className="font-semibold">Sales by day, last 14 days (KES)</h2>
                <ChartContainer config={{ revenue: { label: "Sales", color: "var(--chart-1)" } }} className="mt-4 h-64 w-full">
                  <BarChart data={d.daily.map((x) => ({ ...x, label: x.day.slice(5) }))}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} />
                    <YAxis tickLine={false} axisLine={false} width={56} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="revenue" fill="var(--color-revenue)" radius={4} />
                  </BarChart>
                </ChartContainer>
              </section>
              <section className="rounded-xl border bg-card p-6">
                <h2 className="font-semibold">Best sellers</h2>
                {d.top_products.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">No sales yet.</p> : (
                  <ol className="mt-4 space-y-3 text-sm">
                    {d.top_products.map((p, i) => <li key={p.name} className="flex justify-between gap-4"><span className="min-w-0 truncate">{i + 1}. {p.name}</span><span className="font-semibold">{p.quantity} sold</span></li>)}
                  </ol>
                )}
              </section>
            </div>
          </>
        )}
    </div>
  );
}
