import { getRequest } from "@tanstack/react-start/server";
import { db, isUuid } from "./db.server";
import { loadProductsByIds } from "./catalog.server";
import { loadRoles } from "./admin.server";
import { normalizeKenyanPhone } from "./format";
import { requestAccessToken } from "./token-cookie";

export async function loadAccount(userId: string) {
  const [profile, orders, appointments, prescriptions, me] = await Promise.all([
    db().from("profiles").select("display_name, email, phone").eq("user_id", userId).maybeSingle(),
    db().from("orders").select("order_number, access_token, created_at, status, payment_status, total, fulfilment").eq("user_id", userId).order("created_at", { ascending: false }).limit(50),
    db().from("appointments").select("reference, manage_token, starts_at, status, branch:branches(name), service:services(name)").eq("user_id", userId).order("starts_at", { ascending: false }).limit(50),
    db().from("prescription_requests").select("reference, created_at, status, quote_amount, staff_reply, lens_interest").eq("user_id", userId).order("created_at", { ascending: false }).limit(50),
    loadRoles(userId),
  ]);
  return {
    profile: (profile.data ?? null) as { display_name: string | null; email: string | null; phone: string | null } | null,
    orders: (orders.data ?? []) as { order_number: string; access_token: string; created_at: string; status: string; payment_status: string; total: number; fulfilment: string }[],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    appointments: ((appointments.data ?? []) as any[]).map((a) => ({
      reference: a.reference as string, manage_token: a.manage_token as string, starts_at: a.starts_at as string, status: a.status as string,
      branch_name: (a.branch?.name ?? "") as string, service_name: (a.service?.name ?? "") as string,
    })),
    prescriptions: (prescriptions.data ?? []) as { reference: string; created_at: string; status: string; quote_amount: number | null; staff_reply: string | null; lens_interest: string | null }[],
    me,
  };
}

export async function saveProfile(userId: string, displayName: string, phoneInput: string) {
  const phone = phoneInput.trim() ? normalizeKenyanPhone(phoneInput) : null;
  if (phoneInput.trim() && !phone) return { ok: false, message: "Enter a valid Kenyan mobile number." };
  const { error } = await db().from("profiles").upsert({ user_id: userId, display_name: displayName.trim() || null, phone, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  return error ? { ok: false, message: "We could not save your details." } : { ok: true, message: "Details saved." };
}

export async function wishlistIds(userId: string): Promise<string[]> {
  const { data } = await db().from("wishlists").select("product_id").eq("user_id", userId).limit(500);
  return ((data ?? []) as { product_id: string }[]).map((r) => r.product_id);
}
export async function wishlistProducts(userId: string) {
  return loadProductsByIds(await wishlistIds(userId));
}
export async function toggleWishlist(userId: string, productId: string): Promise<{ saved: boolean }> {
  if (!isUuid(productId)) return { saved: false };
  const { data } = await db().from("wishlists").delete().eq("user_id", userId).eq("product_id", productId).select("id");
  if (data?.length) return { saved: false };
  const { error } = await db().from("wishlists").insert({ user_id: userId, product_id: productId });
  return { saved: !error };
}

/** Grants staff/admin roles from an email invitation after proving the caller
 * controls that email via their verified Supabase token. Runs with the service
 * role so RLS cannot hide invitations from the invitee. */
export async function claimMyInvites(userId: string) {
  const token = requestAccessToken(getRequest());
  if (!token) return { claimed: false, roles: [] as string[] };

  const { data: authData, error: authError } = await db().auth.getUser(token);
  const email = authData.user?.email?.trim().toLowerCase() ?? "";
  if (authError || !email || authData.user?.id !== userId) return { claimed: false, roles: [] as string[] };

  const { data: invites, error: inviteError } = await db()
    .from("invitations")
    .select("id, role")
    .eq("email", email)
    .is("used_at", null);
  if (inviteError || !invites?.length) return { claimed: false, roles: [] as string[] };

  const roles: string[] = [];
  for (const invite of invites as { id: string; role: string }[]) {
    if (invite.role !== "admin" && invite.role !== "staff") continue;
    const { error: roleError } = await db()
      .from("user_roles")
      .upsert({ user_id: userId, role: invite.role }, { onConflict: "user_id,role" });
    if (roleError) {
      console.error("Invite role grant failed", roleError);
      continue;
    }
    await db().from("invitations").update({ used_at: new Date().toISOString() }).eq("id", invite.id);
    roles.push(invite.role);
  }
  return { claimed: roles.length > 0, roles, me: await loadRoles(userId) };
}

export async function addReview(userId: string, productId: string, rating: number, body: string) {
  if (!isUuid(productId)) return { ok: false, message: "Product not found." };
  const { data: existing } = await db().from("reviews").select("id").eq("user_id", userId).eq("product_id", productId).limit(1);
  if (existing?.length) return { ok: false, message: "You have already reviewed this product." };
  const { data: profile } = await db().from("profiles").select("display_name").eq("user_id", userId).maybeSingle();
  const { error } = await db().from("reviews").insert({
    user_id: userId, product_id: productId, rating, body: body.trim(), author_name: profile?.display_name?.split("@")[0] ?? "Customer", status: "pending",
  });
  return error ? { ok: false, message: "We could not save your review." } : { ok: true, message: "Thank you. Your review will appear once our team has checked it." };
}
