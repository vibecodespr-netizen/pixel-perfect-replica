import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ImageUp, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useAccount } from "@/hooks/use-site";
import { DAYS, getResource, type Field, type ResourceKey } from "@/lib/admin-resources";
import { formatDateTime, formatKES, titleCase } from "@/lib/format";
import { canAction } from "@/lib/permissions";
import { adminDelete, adminList, adminSave, adminUpload } from "@/lib/private.functions";

type Row = Record<string, unknown>;
const PAGE = 25;
const MONEY = /(_kes|^amount|^total|quote_amount|min_spend)$/;
const NONE = "__none__";

/** Labels for a linked list (for example category names), keyed by id. */
export function useRefLabels(key: ResourceKey | undefined) {
  const list = useServerFn(adminList);
  const query = useQuery({
    queryKey: ["admin", "refs", key], enabled: !!key, staleTime: 60_000,
    queryFn: () => list({ data: { resource: key ?? "categories", pageSize: 500 } }),
  });
  const labelKey = key ? getResource(key).labelKey : "name";
  const idKey = key ? (getResource(key).idKey ?? "id") : "id";
  const options = ((query.data?.rows ?? []) as Row[]).map((r) => ({ id: String(r[idKey] ?? r["id"]), label: String(r[labelKey] ?? r["email"] ?? r[idKey] ?? r["id"]) }));
  return { options, label: (id: unknown) => options.find((o) => o.id === id)?.label ?? (id ? "—" : "") };
}

function toLocalInput(iso: unknown): string {
  if (typeof iso !== "string" || !iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : new Date(d.getTime() + 3 * 3600_000).toISOString().slice(0, 16);
}

function Cell({ field, value }: { field: Field; value: unknown }) {
  const ref = useRefLabels(field.type === "ref" ? (field.ref as ResourceKey) : undefined);
  if (value === null || value === undefined || value === "") return <span className="text-muted-foreground">—</span>;
  switch (field.type) {
    case "boolean": return <span className={value ? "font-medium text-success" : "text-muted-foreground"}>{value ? "Yes" : "No"}</span>;
    case "datetime": return <>{formatDateTime(String(value))}</>;
    case "ref": return <>{ref.label(value)}</>;
    case "color": return <span className="inline-flex items-center gap-2"><span className="size-4 rounded-full border" style={{ backgroundColor: String(value) }} />{String(value)}</span>;
    case "tags": case "days": return <>{(value as string[]).map(titleCase).join(", ")}</>;
    case "number": return <>{MONEY.test(field.key) ? formatKES(Number(value)) : String(value)}</>;
    case "select": return <>{titleCase(String(value))}</>;
    default: return <span className="line-clamp-2 max-w-xs">{String(value)}</span>;
  }
}

function FieldInput({ field, value, onChange }: { field: Field; value: unknown; onChange: (v: unknown) => void }) {
  const id = `f-${field.key}`;
  const ref = useRefLabels(field.type === "ref" ? (field.ref as ResourceKey) : undefined);
  const upload = useServerFn(adminUpload);
  const [uploading, setUploading] = useState(false);
  const addImage = async (file: File | undefined, done: (url: string) => void) => {
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.set("file", file);
      const r = await upload({ data: form });
      if (r.ok) done(r.url); else toast.error(r.message);
    } catch { toast.error("We could not upload the image."); } finally { setUploading(false); }
  };

  if (field.readOnly) {
    return <div className="rounded-lg bg-muted px-3 py-2 text-sm whitespace-pre-line"><Cell field={field} value={value} /></div>;
  }
  switch (field.type) {
    case "textarea": return <Textarea id={id} rows={field.key === "body" ? 14 : 3} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />;
    case "number": return <Input id={id} type="number" min={0} inputMode="numeric" value={value === null || value === undefined ? "" : String(value)} onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))} />;
    case "boolean": return <div className="flex h-9 items-center"><Switch id={id} checked={value === true} onCheckedChange={onChange} /></div>;
    case "select":
      return (
        <Select value={typeof value === "string" && value ? value : NONE} onValueChange={(v) => onChange(v === NONE ? null : v)}>
          <SelectTrigger id={id}><SelectValue /></SelectTrigger>
          <SelectContent>{!field.required && <SelectItem value={NONE}>Not set</SelectItem>}{field.options?.map((o) => <SelectItem key={o} value={o}>{titleCase(o)}</SelectItem>)}</SelectContent>
        </Select>
      );
    case "ref":
      return (
        <Select value={typeof value === "string" && value ? value : NONE} onValueChange={(v) => onChange(v === NONE ? null : v)}>
          <SelectTrigger id={id}><SelectValue placeholder="Choose…" /></SelectTrigger>
          <SelectContent>{!field.required && <SelectItem value={NONE}>None</SelectItem>}{ref.options.map((o) => <SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>)}</SelectContent>
        </Select>
      );
    case "tags": case "days": {
      const all: readonly string[] = field.type === "days" ? DAYS : (field.options ?? []);
      const current = Array.isArray(value) ? (value as string[]) : [];
      return (
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {all.map((o) => (
            <Label key={o} htmlFor={`${id}-${o}`} className="flex items-center gap-2 font-normal">
              <Checkbox id={`${id}-${o}`} checked={current.includes(o)} onCheckedChange={(c) => onChange(c === true ? [...current, o] : current.filter((x) => x !== o))} />{titleCase(o)}
            </Label>
          ))}
        </div>
      );
    }
    case "images": case "image": {
      const urls = field.type === "image" ? (value ? [String(value)] : []) : Array.isArray(value) ? (value as string[]) : [];
      const set = (next: string[]) => onChange(field.type === "image" ? (next[0] ?? null) : next);
      return (
        <div>
          <div className="flex flex-wrap gap-3">
            {urls.map((u) => (
              <div key={u} className="relative size-20 overflow-hidden rounded-lg border bg-muted">
                <img src={u} alt="" className="size-full object-cover" />
                <button type="button" aria-label="Remove photo" onClick={() => set(urls.filter((x) => x !== u))} className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-background/90"><X className="size-3.5" /></button>
              </div>
            ))}
            {(field.type === "images" ? urls.length < 8 : urls.length === 0) && (
              <label className="grid size-20 cursor-pointer place-items-center rounded-lg border-2 border-dashed text-muted-foreground hover:border-secondary">
                <ImageUp className="size-5" /><span className="sr-only">Upload photo</span>
                <input id={id} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={uploading} onChange={(e) => void addImage(e.target.files?.[0], (url) => set([...urls, url]))} />
              </label>
            )}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{uploading ? "Uploading…" : "JPG, PNG or WebP up to 5 MB. The first photo is the main one."}</p>
        </div>
      );
    }
    case "hours": {
      const hours = (value && typeof value === "object" ? value : {}) as Record<string, [string, string] | null | undefined>;
      return (
        <div className="space-y-2">
          {DAYS.map((d) => {
            const range = hours[d] ?? null;
            return (
              <div key={d} className="grid grid-cols-[6.5rem_1fr_auto_1fr] items-center gap-2">
                <Label htmlFor={`${id}-${d}`} className="flex items-center gap-2 font-normal">
                  <Checkbox id={`${id}-${d}`} checked={range !== null} onCheckedChange={(c) => onChange({ ...hours, [d]: c === true ? ["09:00", "18:00"] : null })} />{titleCase(d)}
                </Label>
                {range ? (
                  <>
                    <Input type="time" aria-label={`${d} opens`} value={range[0]} onChange={(e) => onChange({ ...hours, [d]: [e.target.value, range[1]] })} />
                    <span className="text-muted-foreground">to</span>
                    <Input type="time" aria-label={`${d} closes`} value={range[1]} onChange={(e) => onChange({ ...hours, [d]: [range[0], e.target.value] })} />
                  </>
                ) : <span className="col-span-3 text-sm text-muted-foreground">Closed</span>}
              </div>
            );
          })}
        </div>
      );
    }
    case "datetime": return <Input id={id} type="datetime-local" value={toLocalInput(value)} onChange={(e) => onChange(e.target.value ? `${e.target.value}:00+03:00` : null)} />;
    case "date": return <Input id={id} type="date" value={String(value ?? "")} onChange={(e) => onChange(e.target.value || null)} />;
    case "color": return <div className="flex items-center gap-3"><input id={id} type="color" className="size-10 cursor-pointer rounded border" value={String(value ?? "#1E293B")} onChange={(e) => onChange(e.target.value)} /><span className="text-sm text-muted-foreground">{String(value ?? "")}</span></div>;
    default: return <Input id={id} maxLength={300} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />;
  }
}

export function ResourceManager({ resourceKey, filter, fixed, rowActions, compact = false }: {
  resourceKey: ResourceKey; filter?: { column: string; value: string } | undefined; fixed?: Row | undefined;
  rowActions?: ((row: Row) => ReactNode) | undefined; compact?: boolean | undefined;
}) {
  const res = getResource(resourceKey);
  const isAdmin = useAccount().data?.me?.isAdmin ?? false;
  const queryClient = useQueryClient();
  const list = useServerFn(adminList);
  const save = useServerFn(adminSave);
  const remove = useServerFn(adminDelete);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [applied, setApplied] = useState("");
  const [editing, setEditing] = useState<{ id: string | null; values: Row } | null>(null);
  const [deleting, setDeleting] = useState<Row | null>(null);
  const [error, setError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["admin", "list", resourceKey, page, applied, filter?.value],
    queryFn: () => list({ data: { resource: resourceKey, page, pageSize: PAGE, filter, search: applied || undefined } }),
    retry: false,
  });
  const refresh = () => { void queryClient.invalidateQueries({ queryKey: ["admin"] }); };
  const saveMutation = useMutation({
    mutationFn: (e: { id: string | null; values: Row }) => save({ data: { resource: resourceKey, id: e.id, values: { ...e.values, ...fixed } } }),
    onSuccess: (r) => { if (r.ok) { toast.success("Saved"); setEditing(null); setError(null); refresh(); } else setError(r.message); },
    onError: () => setError("We could not save this. Please try again."),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => remove({ data: { resource: resourceKey, id } }),
    onSuccess: (r) => { if (r.ok) toast.success(r.message); else toast.error(r.message); setDeleting(null); refresh(); },
    onError: () => toast.error("We could not delete this."),
  });

  const columns = res.fields.filter((f) => f.list && f.key !== filter?.column);
  const formFields = res.fields.filter((f) => f.key !== filter?.column && !(fixed && f.key in fixed));
  const editable = res.fields.some((f) => !f.readOnly);
  const rows = (query.data?.rows ?? []) as Row[];
  const pages = Math.max(1, Math.ceil((query.data?.total ?? 0) / PAGE));
  const openNew = () => { setError(null); setEditing({ id: null, values: Object.fromEntries(res.fields.filter((f) => f.fallback !== undefined).map((f) => [f.key, f.fallback])) }); };
  const submit = (e: FormEvent) => { e.preventDefault(); if (editing) saveMutation.mutate(editing); };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <form onSubmit={(e) => { e.preventDefault(); setPage(1); setApplied(search); }} className="flex gap-2" role="search">
          <Label htmlFor={`search-${resourceKey}`} className="sr-only">Search {res.title}</Label>
          <Input id={`search-${resourceKey}`} placeholder={`Search ${res.title.toLowerCase()}…`} value={search} onChange={(e) => setSearch(e.target.value)} className="w-56" maxLength={60} />
          <Button type="submit" variant="outline" size="icon" aria-label="Search"><Search className="size-4" /></Button>
        </form>
        {res.canCreate && canAction(isAdmin, resourceKey, "create") && <Button onClick={openNew}><Plus className="size-4" /> Add {res.singular}</Button>}
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow>{columns.map((f) => <TableHead key={f.key}>{f.label}</TableHead>)}<TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
          <TableBody>
            {query.isLoading ? Array.from({ length: compact ? 2 : 5 }, (_, i) => <TableRow key={i}><TableCell colSpan={columns.length + 1}><Skeleton className="h-6" /></TableCell></TableRow>)
              : query.isError ? <TableRow><TableCell colSpan={columns.length + 1} className="py-10 text-center text-destructive">We could not load this list. You may not have access.</TableCell></TableRow>
              : rows.length === 0 ? <TableRow><TableCell colSpan={columns.length + 1} className="py-10 text-center text-muted-foreground">Nothing here yet.</TableCell></TableRow>
              : rows.map((row) => (
                <TableRow key={String(row["id"])}>
                  {columns.map((f) => <TableCell key={f.key}><Cell field={f} value={row[f.key]} /></TableCell>)}
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      {rowActions?.(row)}
                      <Button variant="ghost" size="icon" aria-label={editable ? "Edit" : "View"} onClick={() => { setError(null); setEditing({ id: String(row["id"]), values: { ...row } }); }}><Pencil className="size-4" /></Button>
                      {res.canDelete && canAction(isAdmin, resourceKey, "delete") && <Button variant="ghost" size="icon" aria-label="Delete" onClick={() => setDeleting(row)}><Trash2 className="size-4 text-destructive" /></Button>}
                    </div>
                  </TableCell>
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

      <Dialog open={editing !== null} onOpenChange={(open) => { if (!open) setEditing(null); }}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing?.id ? (editable ? `Edit ${res.singular}` : titleCase(res.singular)) : `Add ${res.singular}`}</DialogTitle>
            <DialogDescription>{res.description}</DialogDescription>
          </DialogHeader>
          {editing && (
            <form onSubmit={submit} className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                {formFields.filter((f) => editing.id || !f.readOnly).map((f) => (
                  <div key={f.key} className={["textarea", "images", "image", "hours", "tags", "days"].includes(f.type) ? "space-y-2 sm:col-span-2" : "space-y-2"}>
                    <Label htmlFor={`f-${f.key}`}>{f.label}{f.required && !f.readOnly && <span className="text-destructive"> *</span>}</Label>
                    <FieldInput field={f} value={editing.values[f.key]} onChange={(v) => setEditing((prev) => (prev ? { ...prev, values: { ...prev.values, [f.key]: v } } : prev))} />
                    {f.help && <p className="text-xs text-muted-foreground">{f.help}</p>}
                  </div>
                ))}
              </div>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setEditing(null)}>{editable ? "Cancel" : "Close"}</Button>
                {editable && <Button type="submit" disabled={saveMutation.isPending}>{saveMutation.isPending ? "Saving…" : "Save"}</Button>}
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleting !== null} onOpenChange={(open) => { if (!open) setDeleting(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Delete this {res.singular}?</AlertDialogTitle><AlertDialogDescription>“{String(deleting?.[res.labelKey] ?? "")}” will be removed permanently.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Keep</AlertDialogCancel><AlertDialogAction onClick={() => { if (deleting) deleteMutation.mutate(String(deleting["id"])); }}>Delete</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
