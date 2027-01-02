import { db, isUuid } from "./db.server";
import { DAYS, getResource, type Field, type ResourceKey } from "./admin-resources";
import { normalizeKenyanPhone, slugify } from "./format";
import { ADMIN_READ, canWrite, type Actor, type Me, type Role } from "./permissions";

export { canWrite, type Actor, type Me, type Role };

export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };
export type Row = Record<string, JsonValue>;

export async function loadRoles(userId: string): Promise<Me> {
  const { data } = await db().from("user_roles").select("role").eq("user_id", userId);
  const roles = ((data ?? []) as { role: string }[]).map((r) => r.role).filter((r): r is Role => r === "admin" || r === "staff");
  return { roles, isAdmin: roles.includes("admin"), isStaff: roles.length > 0 };
}

/** Refuses anyone who is not staff (or not an admin, when `needAdmin`). Never trusts a role sent by the browser. */
export async function requireStaff(userId: string, needAdmin = false): Promise<Actor> {
  const me = await loadRoles(userId);
  if (!me.isStaff || (needAdmin && !me.isAdmin)) throw new Error("Forbidden");
  return { userId, isAdmin: me.isAdmin };
}

async function audit(actor: Actor, table: string, action: string, recordId: string | null, summary: string | null): Promise<void> {
  const { error } = await db().from("audit_logs").insert({ actor_id: actor.userId, table_name: table, action, record_id: recordId, summary });
  if (error) console.error("Audit log failed", error);
}
function summaryOf(row: Record<string, unknown> | null | undefined): string | null {
  for (const k of ["name", "title", "order_number", "reference", "code", "email", "color_name", "author_name", "display_name"]) {
    const v = row?.[k];
    if (typeof v === "string" && v) return v.slice(0, 200);
  }
  return null;
}

class InputError extends Error {}

function coerce(field: Field, value: unknown): unknown {
  const empty = value === undefined || value === null || value === "";
  if (empty) {
    if (field.required) throw new InputError(`${field.label} is required.`);
    if (field.type === "boolean") return field.fallback ?? false;
    if (field.type === "tags" || field.type === "images" || field.type === "days") return [];
    return field.fallback ?? null;
  }
  switch (field.type) {
    case "number": {
      const n = Number(value);
      if (!Number.isFinite(n) || n < 0 || n > 100_000_000) throw new InputError(`${field.label} must be a positive number.`);
      return Math.round(n);
    }
    case "boolean": return value === true;
    case "select":
      if (typeof value !== "string" || !field.options?.includes(value)) throw new InputError(`${field.label} is not a valid choice.`);
      return value;
    case "ref":
      if (typeof value !== "string" || !isUuid(value)) throw new InputError(`${field.label} is not valid.`);
      return value;
    case "tags": case "days": {
      const allowed: readonly string[] = field.type === "days" ? DAYS : (field.options ?? []);
      if (!Array.isArray(value) || value.some((v) => typeof v !== "string" || !allowed.includes(v))) throw new InputError(`${field.label} is not valid.`);
      return value;
    }
    case "images":
      if (!Array.isArray(value) || value.length > 8 || value.some((v) => typeof v !== "string" || !/^(https:\/\/|\/)[^\s"'<>]{1,500}$/.test(v))) throw new InputError("Photos are not valid.");
      return value;
    case "image":
      if (typeof value !== "string" || !/^(https:\/\/|\/)[^\s"'<>]{1,500}$/.test(value)) throw new InputError(`${field.label} is not valid.`);
      return value;
    case "hours": {
      if (typeof value !== "object" || Array.isArray(value)) throw new InputError("Opening hours are not valid.");
      const out: Record<string, [string, string] | null> = {};
      for (const day of DAYS) {
        const v = (value as Record<string, unknown>)[day];
        if (Array.isArray(v) && v.length === 2 && v.every((t) => typeof t === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(t)) && (v[0] as string) < (v[1] as string)) out[day] = [v[0] as string, v[1] as string];
        else if (v === null || v === undefined) out[day] = null;
        else throw new InputError("Each open day needs an opening time before its closing time.");
      }
      return out;
    }
    case "datetime": case "date": {
      const d = new Date(String(value));
      if (Number.isNaN(d.getTime())) throw new InputError(`${field.label} is not a valid date.`);
      return field.type === "date" ? String(value).slice(0, 10) : d.toISOString();
    }
    case "color":
      if (typeof value !== "string" || !/^#[0-9a-fA-F]{6}$/.test(value)) throw new InputError("Pick a colour.");
      return value;
    case "slug": return slugify(String(value));
    default: {
      const text = String(value).trim();
      if (text.length > (field.type === "textarea" ? 20_000 : 300)) throw new InputError(`${field.label} is too long.`);
      return text;
    }
  }
}

export type SaveResult = { ok: true; id: string } | { ok: false; message: string };

export async function listRows(actor: Actor, key: ResourceKey, opts: { page: number; pageSize: number; filter?: { column: string; value: string } | undefined; search?: string | undefined }) {
  const res = getResource(key);
  if (ADMIN_READ.includes(key) && !actor.isAdmin) throw new Error("Forbidden");
  let query = db().from(res.table).select("*", { count: "exact" });
  if (opts.filter && res.fields.some((f) => f.key === opts.filter?.column)) query = query.eq(opts.filter.column, opts.filter.value);
  const search = opts.search?.replace(/[,()%*\\]/g, " ").trim().slice(0, 60);
  if (search) query = query.ilike(res.labelKey, `%${search}%`);
  const from = (opts.page - 1) * opts.pageSize;
  const { data, count, error } = await query.order(res.orderBy, { ascending: res.ascending ?? false }).order("id").range(from, from + opts.pageSize - 1);
  if (error) {
    console.error(`List ${res.table} failed`, error);
    throw new Error("Could not load this list");
  }
  return { rows: (data ?? []) as Row[], total: count ?? 0 };
}

export async function saveRow(actor: Actor, key: ResourceKey, id: string | null, values: Record<string, unknown>): Promise<SaveResult> {
  const res = getResource(key);
  if (!id && !res.canCreate) return { ok: false, message: "New entries cannot be added here." };
  if (!canWrite(actor, key, id ? "update" : "create")) return { ok: false, message: "Only an admin can change this." };
  const row: Record<string, unknown> = {};
  try {
    for (const field of res.fields) {
      if (field.readOnly) continue;
      if (id && !(field.key in values)) continue;
      row[field.key] = coerce(field, values[field.key]);
    }
  } catch (error) {
    if (error instanceof InputError) return { ok: false, message: error.message };
    throw error;
  }
  const slugField = res.fields.find((f) => f.type === "slug");
  if (slugField && !row[slugField.key] && (!id || slugField.key in row)) {
    const source = String(row["name"] ?? row["title"] ?? "");
    row[slugField.key] = slugify(source) || crypto.randomUUID().slice(0, 8);
  }
  if (key === "promotions" && typeof row["code"] === "string") row["code"] = row["code"].toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (key === "invitations" && typeof row["email"] === "string") row["email"] = row["email"].toLowerCase();
  if (key === "branches" && typeof row["whatsapp"] === "string") row["whatsapp"] = normalizeKenyanPhone(row["whatsapp"]) ?? row["whatsapp"].replace(/\D/g, "");
  if (key === "blog" && !row["published_at"] && !id) row["published_at"] = new Date().toISOString();

  const query = id ? db().from(res.table).update(row).eq("id", id).select("*") : db().from(res.table).insert(row).select("*");
  const { data, error } = await query;
  if (error) {
    if (error.code === "23505") return { ok: false, message: "Another entry already uses that name or code." };
    if (error.code === "23503") return { ok: false, message: "A linked item no longer exists." };
    if (error.code === "42501") return { ok: false, message: "Only an admin can change this." };
    console.error(`Save ${res.table} failed`, error);
    return { ok: false, message: "We could not save this. Please try again." };
  }
  const saved = (data as (Record<string, unknown> & { id: string })[] | null)?.[0];
  if (!saved) return { ok: false, message: "That entry no longer exists." };
  await audit(actor, res.table, id ? "update" : "insert", saved.id, summaryOf(saved));
  return { ok: true, id: saved.id };
}

export async function deleteRow(actor: Actor, key: ResourceKey, id: string): Promise<{ ok: boolean; message: string }> {
  const res = getResource(key);
  if (!res.canDelete) return { ok: false, message: "Entries here cannot be deleted." };
  if (!canWrite(actor, key, "delete")) return { ok: false, message: "Only an admin can delete this." };
  const { data, error } = await db().from(res.table).delete().eq("id", id).select("*");
  if (error?.code === "23503") return { ok: false, message: "This is used by orders or appointments. Hide it instead of deleting it." };
  if (error || !data?.length) return { ok: false, message: "We could not delete this." };
  await audit(actor, res.table, "delete", id, summaryOf(data[0] as Record<string, unknown>));
  return { ok: true, message: "Deleted." };
}

const ORDER_STATUSES = ["placed", "confirmed", "processing", "ready", "dispatched", "completed", "cancelled"];
const PAYMENT_STATUSES = ["unpaid", "pending", "paid", "failed", "refunded"];

export async function listOrders(actor: Actor, page: number, status?: string) {
  let query = db().from("orders")
    .select("*, branch:branches(name), items:order_items(name, variant_name, unit_price, quantity), events:order_events(status, note, created_at), payments(method, amount, status, mpesa_receipt, phone, created_at)", { count: "exact" });
  if (status && ORDER_STATUSES.includes(status)) query = query.eq("status", status);
  const { data, count, error } = await query.order("created_at", { ascending: false }).range((page - 1) * 25, page * 25 - 1);
  if (error) throw new Error("Could not load orders");
  return { rows: (data ?? []) as Row[], total: count ?? 0 };
}

export async function updateOrder(actor: Actor, id: string, change: { status?: string | undefined; payment_status?: string | undefined; delivery_fee?: number | undefined; note?: string | undefined }) {
  const { data: order } = await db().from("orders").select("id, order_number, status, payment_status, subtotal, discount").eq("id", id).maybeSingle();
  if (!order) return { ok: false, message: "Order not found." };
  if (order.status === "cancelled" && change.status && change.status !== "cancelled") {
    return { ok: false, message: "Cancelled orders are final." };
  }
  const patch: Record<string, unknown> = {};
  if (change.status && ORDER_STATUSES.includes(change.status)) patch["status"] = change.status;
  if (change.payment_status && PAYMENT_STATUSES.includes(change.payment_status)) patch["payment_status"] = change.payment_status;
  if (change.delivery_fee !== undefined) {
    patch["delivery_fee"] = change.delivery_fee;
    patch["total"] = order.subtotal - order.discount + change.delivery_fee;
  }
  if (Object.keys(patch).length === 0) return { ok: false, message: "Nothing to change." };
  const { error } = await db().from("orders").update(patch).eq("id", id);
  if (error) return { ok: false, message: "We could not update the order." };
  await audit(actor, "orders", "update", id, `${order.order_number}: ${Object.entries(patch).map(([k, v]) => `${k} ${String(v)}`).join(", ")}`);
  if (patch["status"] && patch["status"] !== order.status) {
    await db().from("order_events").insert({ order_id: id, status: patch["status"], note: change.note?.trim() || null });
    // Cancelling returns the items to stock; un-cancelling is not offered.
    if (patch["status"] === "cancelled" && order.status !== "cancelled") {
      const { error: restockError } = await db().rpc("restock_order", { _order_id: id });
      if (restockError) console.error("Restock order failed", restockError);
    }
  } else if (patch["payment_status"] && patch["payment_status"] !== order.payment_status) {
    await db().from("order_events").insert({ order_id: id, status: order.status, note: `Payment marked ${patch["payment_status"]}${change.note?.trim() ? ` — ${change.note.trim()}` : ""}` });
  } else if (change.note?.trim()) {
    await db().from("order_events").insert({ order_id: id, status: order.status, note: change.note.trim() });
  }
  return { ok: true, message: "Order updated." };
}

export async function loadOverview(actor: Actor) {
  const { data, error } = await db().rpc("admin_overview");
  if (error) {
    console.error("Overview failed", error);
    throw new Error("Could not load the overview");
  }
  return data as {
    orders_30d: number; revenue_30d: number; open_orders: number; upcoming_appointments: number; low_stock: number;
    pending_reviews: number; new_messages: number; new_prescriptions: number; products: number; sample_products: number;
    daily: { day: string; orders: number; revenue: number }[]; top_products: { name: string; quantity: number }[];
  };
}

export async function prescriptionFileUrl(id: string): Promise<string | null> {
  const { data } = await db().from("prescription_requests").select("file_path").eq("id", id).maybeSingle();
  if (!data) return null;
  const signed = await db().storage.from("prescriptions").createSignedUrl(data.file_path, 300);
  return signed.data?.signedUrl ?? null;
}

const IMAGE_TYPES = new Map([["image/jpeg", "jpg"], ["image/png", "png"], ["image/webp", "webp"], ["image/avif", "avif"]]);
export async function uploadMedia(file: File): Promise<{ ok: true; url: string } | { ok: false; message: string }> {
  const ext = IMAGE_TYPES.get(file.type);
  if (!ext) return { ok: false, message: "Upload a JPG, PNG, WebP or AVIF image." };
  if (file.size > 5 * 1024 * 1024) return { ok: false, message: "The image is larger than 5 MB." };
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await db().storage.from("media").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) {
    console.error("Media upload failed", error);
    return { ok: false, message: "We could not upload the image." };
  }
  return { ok: true, url: `/api/public/media/${path}` };
}

export async function loadTeam(actor: Actor) {
  const { data: roles } = await db().from("user_roles").select("id, user_id, role, created_at").in("role", ["admin", "staff"]).order("created_at");
  const ids = [...new Set(((roles ?? []) as { user_id: string }[]).map((r) => r.user_id))];
  const { data: profiles } = ids.length ? await db().from("profiles").select("user_id, display_name, email").in("user_id", ids) : { data: [] };
  return ((roles ?? []) as { id: string; user_id: string; role: string; created_at: string }[]).map((r) => {
    const p = ((profiles ?? []) as { user_id: string; display_name: string | null; email: string | null }[]).find((x) => x.user_id === r.user_id);
    return { ...r, name: p?.display_name ?? null, email: p?.email ?? null };
  });
}

export async function revokeRole(actor: Actor, roleId: string) {
  const { data: row } = await db().from("user_roles").select("id, user_id, role").eq("id", roleId).maybeSingle();
  if (!row) return { ok: false, message: "Role not found." };
  if (row.user_id === actor.userId && row.role === "admin") return { ok: false, message: "You cannot remove your own admin access." };
  const { error } = await db().from("user_roles").delete().eq("id", roleId);
  if (error) return { ok: false, message: "We could not remove that access." };
  await audit(actor, "user_roles", "delete", roleId, `${row.role} access removed`);
  return { ok: true, message: "Access removed." };
}

// The three launch articles are sample content even before the is_sample
// column migration is applied. Kept here so one-click removal works on the
// live database regardless of migration state.
const KNOWN_SAMPLE_BLOG_SLUGS = new Set([
  "how-often-should-you-have-an-eye-examination",
  "blue-light-and-screens-what-actually-helps",
  "choosing-frames-for-your-face-shape",
]);

function isSampleBlogPost(post: { title?: unknown; slug?: unknown }): boolean {
  const title = typeof post.title === "string" ? post.title : "";
  const slug = typeof post.slug === "string" ? post.slug : "";
  return /^\s*(sample|\[sample\])\s*[:\-–—]/i.test(title) || KNOWN_SAMPLE_BLOG_SLUGS.has(slug);
}

export async function removeSamples(actor: Actor) {
  // --- Sample products: hard delete when possible, hide when referenced by orders ---
  const { data: removedProducts, error: productError } = await db().from("products").delete().eq("is_sample", true).select("id");
  let productCount = removedProducts?.length ?? 0;
  let productMessage = "";
  if (productError) {
    const hidden = await db().from("products").update({ is_active: false }).eq("is_sample", true).select("id");
    if (hidden.error) return { ok: false, message: "We could not remove the sample products." };
    productCount = hidden.data?.length ?? 0;
    productMessage = `${productCount} sample products hidden (they appear in test orders). `;
  } else if (removedProducts?.length) {
    await audit(actor, "products", "delete", null, `${removedProducts.length} sample products removed`);
  }

  // --- Sample blog articles: find by label/slug (works without the is_sample column) ---
  const { data: posts, error: listError } = await db().from("blog_posts").select("id, title, slug");
  if (listError) {
    return { ok: true, message: `${productMessage}Products processed, but sample articles could not be loaded.` };
  }
  const sampleIds = ((posts ?? []) as { id: string; title: string; slug: string }[])
    .filter(isSampleBlogPost)
    .map((p) => p.id);
  let blogCount = 0;
  if (sampleIds.length) {
    const { data: removedPosts, error: blogError } = await db().from("blog_posts").delete().in("id", sampleIds).select("id");
    if (blogError) {
      // Referenced nowhere by other tables, but RLS/policy hiccups can still block; hide instead.
      const hiddenPosts = await db().from("blog_posts").update({ is_active: false }).in("id", sampleIds).select("id");
      if (hiddenPosts.error) return { ok: false, message: "We could not remove the sample articles." };
      blogCount = hiddenPosts.data?.length ?? 0;
      await audit(actor, "blog_posts", "update", null, `${blogCount} sample articles hidden`);
    } else {
      blogCount = removedPosts?.length ?? sampleIds.length;
      await audit(actor, "blog_posts", "delete", null, `${blogCount} sample articles removed`);
    }
  }

  if (productCount === 0 && blogCount === 0) {
    return { ok: true, message: "No sample content was found — your catalogue is all real content." };
  }
  return { ok: true, message: `${productMessage}${productCount} sample products and ${blogCount} sample articles removed.`.trim() };
}

export async function saveSettings(actor: Actor, v: Record<string, unknown>) {
  const text = (k: string, max = 300) => { const s = String(v[k] ?? "").trim(); return s ? s.slice(0, max) : null; };
  const num = (k: string) => { if (v[k] === "" || v[k] === null || v[k] === undefined) return null; const n = Number(v[k]); return Number.isFinite(n) && n >= 0 ? Math.round(n) : null; };
  const url = (k: string) => { const s = text(k); return s && /^https:\/\/[^\s"'<>]+$/.test(s) ? s : null; };
  const whatsapp = text("whatsapp");
  const { data, error } = await db().from("site_settings").update({
    phone: text("phone", 30), whatsapp: whatsapp ? (normalizeKenyanPhone(whatsapp) ?? whatsapp.replace(/\D/g, "")) : null, email: text("email", 255),
    announcement: text("announcement", 200), delivery_fee_nairobi: num("delivery_fee_nairobi"), delivery_fee_thika: num("delivery_fee_thika"),
    delivery_fee_other: num("delivery_fee_other"), free_delivery_threshold: num("free_delivery_threshold"),
    appointment_cutoff_hours: num("appointment_cutoff_hours") ?? 2, facebook_url: url("facebook_url"), instagram_url: url("instagram_url"),
    tiktok_url: url("tiktok_url"), youtube_url: url("youtube_url"), updated_at: new Date().toISOString(),
  }).eq("id", 1).select("id");
  if (error || !data?.length) return { ok: false, message: "We could not save the settings." };
  await audit(actor, "site_settings", "update", "1", "Website settings");
  return { ok: true, message: "Settings saved." };
}
