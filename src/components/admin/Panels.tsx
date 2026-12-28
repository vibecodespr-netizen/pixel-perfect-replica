import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRouter } from "@tanstack/react-router";
import { Boxes, FileText, Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useSite } from "@/hooks/use-site";
import { formatDate, formatDateTime, formatKES, titleCase } from "@/lib/format";
import { adminOrders, adminPrescriptionUrl, adminRevoke, adminSaveSettings, adminTeam, adminUpdateOrder } from "@/lib/private.functions";
import { ResourceManager } from "./ResourceManager";

type Row = Record<string, unknown>;

export function ProductsPanel() {
  const [stockFor, setStockFor] = useState<Row | null>(null);
  return (
    <>
      <ResourceManager resourceKey="products" rowActions={(row) => <Button variant="outline" size="sm" onClick={() => setStockFor(row)}><Boxes className="size-4" /> Stock</Button>} />
      <Dialog open={stockFor !== null} onOpenChange={(o) => { if (!o) setStockFor(null); }}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader><DialogTitle>Colours & stock — {String(stockFor?.["name"] ?? "")}</DialogTitle><DialogDescription>Each colour has its own stock count. A product needs at least one colour to be bought.</DialogDescription></DialogHeader>
          {stockFor && <ResourceManager compact resourceKey="inventory" filter={{ column: "product_id", value: String(stockFor["id"]) }} fixed={{ product_id: String(stockFor["id"]) }} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

export function PrescriptionsPanel() {
  const getUrl = useServerFn(adminPrescriptionUrl);
  const open = useMutation({
    mutationFn: (id: string) => getUrl({ data: { id } }),
    onSuccess: (r) => { if (r.url) window.open(r.url, "_blank", "noopener"); else toast.error("The file could not be opened."); },
    onError: () => toast.error("The file could not be opened."),
  });
  return <ResourceManager resourceKey="prescriptions" rowActions={(row) => <Button variant="outline" size="sm" disabled={open.isPending} onClick={() => open.mutate(String(row["id"]))}><FileText className="size-4" /> Open file</Button>} />;
}

const ORDER_STATUSES = ["placed", "confirmed", "processing", "ready", "dispatched", "completed", "cancelled"];
const PAYMENT_STATUSES = ["unpaid", "pending", "paid", "failed", "refunded"];

export function OrdersPanel() {
  const queryClient = useQueryClient();
  const list = useServerFn(adminOrders);
  const update = useServerFn(adminUpdateOrder);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [fee, setFee] = useState("");
  const [note, setNote] = useState("");
  const query = useQuery({ queryKey: ["admin", "orders", page, status], queryFn: () => list({ data: { page, status: status === "all" ? undefined : status } }), retry: false });
  const rows = (query.data?.rows ?? []) as Row[];
  const order = rows.find((r) => r["id"] === openId) ?? null;
  const pages = Math.max(1, Math.ceil((query.data?.total ?? 0) / 25));
  const mutation = useMutation({
    mutationFn: (change: { status?: string; payment_status?: string; delivery_fee?: number; note?: string }) => update({ data: { id: openId ?? "", ...change } }),
    onSuccess: (r) => { if (r.ok) { toast.success(r.message); setNote(""); } else toast.error(r.message); void queryClient.invalidateQueries({ queryKey: ["admin"] }); },
    onError: () => toast.error("We could not update the order."),
  });
  const items = (order?.["items"] ?? []) as { name: string; variant_name: string | null; unit_price: number; quantity: number }[];
  const events = ((order?.["events"] ?? []) as { status: string; note: string | null; created_at: string }[]).slice().sort((a, b) => a.created_at.localeCompare(b.created_at));

  return (
    <div>
      <div className="flex items-center gap-3">
        <Label htmlFor="order-status-filter">Show</Label>
        <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
          <SelectTrigger id="order-status-filter" className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All orders</SelectItem>{ORDER_STATUSES.map((s) => <SelectItem key={s} value={s}>{titleCase(s)}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div className="mt-4 overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>Order</TableHead><TableHead>Placed</TableHead><TableHead>Customer</TableHead><TableHead>Type</TableHead><TableHead>Total</TableHead><TableHead>Payment</TableHead><TableHead>Status</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>
            {query.isLoading ? Array.from({ length: 5 }, (_, i) => <TableRow key={i}><TableCell colSpan={8}><Skeleton className="h-6" /></TableCell></TableRow>)
              : query.isError ? <TableRow><TableCell colSpan={8} className="py-10 text-center text-destructive">We could not load orders.</TableCell></TableRow>
              : rows.length === 0 ? <TableRow><TableCell colSpan={8} className="py-10 text-center text-muted-foreground">No orders yet.</TableCell></TableRow>
              : rows.map((r) => (
                <TableRow key={String(r["id"])}>
                  <TableCell className="font-semibold">{String(r["order_number"])}</TableCell>
                  <TableCell>{formatDateTime(String(r["created_at"]))}</TableCell>
                  <TableCell>{String(r["customer_name"])}<span className="block text-xs text-muted-foreground">+{String(r["phone"])}</span></TableCell>
                  <TableCell>{titleCase(String(r["fulfilment"]))}</TableCell>
                  <TableCell>{formatKES(Number(r["total"]))}</TableCell>
                  <TableCell>{titleCase(String(r["payment_status"]))}</TableCell>
                  <TableCell>{titleCase(String(r["status"]))}</TableCell>
                  <TableCell className="text-right"><Button variant="outline" size="sm" onClick={() => { setOpenId(String(r["id"])); setFee(r["delivery_fee"] === null ? "" : String(r["delivery_fee"])); }}>Open</Button></TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </div>
      {pages > 1 && (
        <div className="mt-4 flex items-center justify-end gap-3 text-sm">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
          <span className="text-muted-foreground">Page {page} of {pages}</span>
          <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next</Button>
        </div>
      )}

      <Dialog open={order !== null} onOpenChange={(o) => { if (!o) setOpenId(null); }}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          {order && (
            <>
              <DialogHeader>
                <DialogTitle>{String(order["order_number"])} — {String(order["customer_name"])}</DialogTitle>
                <DialogDescription>+{String(order["phone"])}{order["email"] ? ` · ${String(order["email"])}` : ""} · {titleCase(String(order["fulfilment"]))} · {titleCase(String(order["payment_method"]))}</DialogDescription>
              </DialogHeader>
              <div className="space-y-5 text-sm">
                <p className="rounded-lg bg-muted p-3">
                  {order["fulfilment"] === "delivery" ? `Deliver to: ${titleCase(String(order["delivery_area"] ?? ""))} — ${String(order["delivery_address"] ?? "")}` : `Branch: ${String((order["branch"] as { name?: string } | null)?.name ?? "—")}`}
                  {order["notes"] ? <span className="mt-1 block">Customer note: {String(order["notes"])}</span> : null}
                </p>
                <ul className="divide-y rounded-lg border">
                  {items.map((i, n) => <li key={n} className="flex justify-between gap-4 p-3"><span>{i.quantity} × {i.name} <span className="text-muted-foreground">({i.variant_name})</span></span><span>{formatKES(i.unit_price * i.quantity)}</span></li>)}
                  <li className="flex justify-between p-3 font-semibold"><span>Total{order["promo_code"] ? ` (code ${String(order["promo_code"])})` : ""}</span><span>{formatKES(Number(order["total"]))}</span></li>
                </ul>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="o-status">Order status</Label>
                    <Select value={String(order["status"])} onValueChange={(v) => mutation.mutate({ status: v, ...(note ? { note } : {}) })} disabled={order["status"] === "cancelled"}>
                      <SelectTrigger id="o-status"><SelectValue /></SelectTrigger>
                      <SelectContent>{ORDER_STATUSES.map((s) => <SelectItem key={s} value={s}>{titleCase(s)}</SelectItem>)}</SelectContent>
                    </Select>
                    {order["status"] === "cancelled" ? <p className="text-xs text-muted-foreground">Cancelled orders are final; the items went back into stock.</p> : <p className="text-xs text-muted-foreground">Cancelling returns the items to stock.</p>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="o-pay">Payment</Label>
                    <Select value={String(order["payment_status"])} onValueChange={(v) => mutation.mutate({ payment_status: v })}>
                      <SelectTrigger id="o-pay"><SelectValue /></SelectTrigger>
                      <SelectContent>{PAYMENT_STATUSES.map((s) => <SelectItem key={s} value={s}>{titleCase(s)}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="o-note">Note shown to the customer with the next status change</Label>
                    <Input id="o-note" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="For example: rider will call before arriving" />
                  </div>
                  {order["fulfilment"] === "delivery" && (
                    <form className="space-y-2 sm:col-span-2" onSubmit={(e) => { e.preventDefault(); if (fee !== "") mutation.mutate({ delivery_fee: Number(fee) }); }}>
                      <Label htmlFor="o-fee">Delivery fee (KES){order["delivery_fee"] === null ? " — not yet confirmed" : ""}</Label>
                      <div className="flex gap-2"><Input id="o-fee" type="number" min={0} value={fee} onChange={(e) => setFee(e.target.value)} /><Button type="submit" variant="outline" disabled={fee === "" || mutation.isPending}>Set fee</Button></div>
                    </form>
                  )}
                </div>
                <div>
                  <h3 className="font-semibold">History</h3>
                  <ol className="mt-2 space-y-1">{events.map((e, n) => <li key={n} className="flex justify-between gap-4"><span>{titleCase(e.status)}{e.note ? ` — ${e.note}` : ""}</span><span className="text-muted-foreground">{formatDateTime(e.created_at)}</span></li>)}</ol>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

const SETTINGS: { key: string; label: string; help?: string; type?: string }[] = [
  { key: "phone", label: "Phone number", help: "Shown across the site, for example +254796409585." },
  { key: "whatsapp", label: "WhatsApp number", help: "Used for the WhatsApp button." },
  { key: "email", label: "Email" },
  { key: "announcement", label: "Announcement bar", help: "A short line shown at the top of every page. Leave empty to hide it." },
  { key: "delivery_fee_nairobi", label: "Delivery fee — Nairobi (KES)", type: "number", help: "Leave empty to confirm the fee with each customer." },
  { key: "delivery_fee_thika", label: "Delivery fee — Thika (KES)", type: "number" },
  { key: "delivery_fee_other", label: "Delivery fee — rest of Kenya (KES)", type: "number" },
  { key: "free_delivery_threshold", label: "Free delivery for orders over (KES)", type: "number", help: "Leave empty for no free delivery." },
  { key: "appointment_cutoff_hours", label: "Customers can reschedule or cancel until (hours before)", type: "number" },
  { key: "facebook_url", label: "Facebook link" }, { key: "instagram_url", label: "Instagram link" },
  { key: "tiktok_url", label: "TikTok link" }, { key: "youtube_url", label: "YouTube link" },
];

export function SettingsPanel() {
  const { settings } = useSite();
  const router = useRouter();
  const save = useServerFn(adminSaveSettings);
  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => { setValues(Object.fromEntries(SETTINGS.map((s) => [s.key, String((settings as unknown as Record<string, unknown>)[s.key] ?? "")]))); }, [settings]);
  const mutation = useMutation({
    mutationFn: () => save({ data: { values } }),
    onSuccess: (r) => { if (r.ok) { toast.success(r.message); void router.invalidate(); } else toast.error(r.message); },
    onError: () => toast.error("We could not save the settings."),
  });
  const submit = (e: FormEvent) => { e.preventDefault(); mutation.mutate(); };
  return (
    <form onSubmit={submit} className="max-w-3xl rounded-xl border bg-card p-6">
      <div className="grid gap-5 sm:grid-cols-2">
        {SETTINGS.map((s) => (
          <div key={s.key} className={s.key === "announcement" ? "space-y-2 sm:col-span-2" : "space-y-2"}>
            <Label htmlFor={`s-${s.key}`}>{s.label}</Label>
            <Input id={`s-${s.key}`} type={s.type ?? "text"} min={0} maxLength={300} value={values[s.key] ?? ""} onChange={(e) => setValues((v) => ({ ...v, [s.key]: e.target.value }))} />
            {s.help && <p className="text-xs text-muted-foreground">{s.help}</p>}
          </div>
        ))}
      </div>
      <Button type="submit" className="mt-6" disabled={mutation.isPending}>{mutation.isPending ? "Saving…" : "Save settings"}</Button>
    </form>
  );
}

export function TeamPanel() {
  const queryClient = useQueryClient();
  const load = useServerFn(adminTeam);
  const revoke = useServerFn(adminRevoke);
  const team = useQuery({ queryKey: ["admin", "team"], queryFn: () => load(), retry: false });
  const mutation = useMutation({
    mutationFn: (id: string) => revoke({ data: { id } }),
    onSuccess: (r) => { if (r.ok) toast.success(r.message); else toast.error(r.message); void queryClient.invalidateQueries({ queryKey: ["admin"] }); },
    onError: () => toast.error("We could not remove that access."),
  });
  return (
    <div className="space-y-10">
      <section>
        <h2 className="text-lg font-semibold">People with access</h2>
        <p className="mt-1 text-sm text-muted-foreground">Admins can change everything. Staff can manage orders, appointments, stock, reviews, messages and prescription quotes.</p>
        <div className="mt-4 overflow-x-auto rounded-xl border bg-card">
          <Table>
            <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Role</TableHead><TableHead>Since</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>
              {team.isLoading ? <TableRow><TableCell colSpan={5}><Skeleton className="h-6" /></TableCell></TableRow>
                : team.isError ? <TableRow><TableCell colSpan={5} className="py-8 text-center text-destructive">Only admins can see the team.</TableCell></TableRow>
                : (team.data ?? []).map((m) => (
                  <TableRow key={m.id}>
                    <TableCell>{m.name ?? "—"}</TableCell><TableCell>{m.email ?? "Has not signed in to the site yet"}</TableCell><TableCell className="font-medium">{titleCase(m.role)}</TableCell><TableCell>{formatDate(m.created_at)}</TableCell>
                    <TableCell className="text-right"><Button variant="ghost" size="sm" disabled={mutation.isPending} onClick={() => mutation.mutate(m.id)}><Trash2 className="size-4 text-destructive" /> Remove</Button></TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </div>
      </section>
      <section>
        <h2 className="text-lg font-semibold">Invite someone</h2>
        <p className="mt-1 text-sm text-muted-foreground">Add their email and role. Ask them to create an account on the website with that email; their access starts the first time they sign in.</p>
        <div className="mt-4"><ResourceManager resourceKey="invitations" /></div>
      </section>
    </div>
  );
}
