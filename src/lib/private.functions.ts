import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { addReview, loadAccount, saveProfile, toggleWishlist, wishlistIds, wishlistProducts } from "./account.server";
import {
  deleteRow, listOrders, listRows, loadOverview, loadTeam, prescriptionFileUrl, removeSamples, requireStaff, revokeRole,
  saveRow, saveSettings, updateOrder, uploadMedia,
} from "./admin.server";
import { isResourceKey, type ResourceKey } from "./admin-resources";

const asClient = (c: unknown) => c as SupabaseClient;
const resource = z.string().refine(isResourceKey, "Unknown list").transform((v) => v as ResourceKey);

// ----- Customer account (each call is keyed on the signed-in user's id) -----
export const getAccount = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(({ context }) => loadAccount(context.userId));
export const updateProfile = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ display_name: z.string().trim().max(100), phone: z.string().trim().max(20) }).parse(d))
  .handler(({ data, context }) => saveProfile(context.userId, data.display_name, data.phone));
export const getWishlistIds = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(({ context }) => wishlistIds(context.userId));
export const getWishlistProducts = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(({ context }) => wishlistProducts(context.userId));
export const toggleWishlistFn = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ productId: z.string().uuid() }).parse(d))
  .handler(({ data, context }) => toggleWishlist(context.userId, data.productId));
export const createReview = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ productId: z.string().uuid(), rating: z.number().int().min(1).max(5), body: z.string().trim().min(10, "Write at least a sentence").max(1000) }).parse(d))
  .handler(({ data, context }) => addReview(context.userId, data.productId, data.rating, data.body));

// ----- Back office (every call checks the caller's role first; data rules also apply to their own access) -----
export const getOverview = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  await requireStaff(asClient(context.supabase));
  return loadOverview(asClient(context.supabase));
});
export const adminList = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      resource, page: z.number().int().min(1).max(10_000).default(1), pageSize: z.number().int().min(1).max(500).default(25),
      filter: z.object({ column: z.string().max(40), value: z.string().uuid() }).optional(), search: z.string().max(60).optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await requireStaff(asClient(context.supabase));
    return listRows(asClient(context.supabase), data.resource, { page: data.page, pageSize: data.pageSize, filter: data.filter, search: data.search });
  });
export const adminSave = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ resource, id: z.string().uuid().nullable(), values: z.record(z.string(), z.unknown()) }).parse(d))
  .handler(async ({ data, context }) => {
    await requireStaff(asClient(context.supabase));
    return saveRow(asClient(context.supabase), data.resource, data.id, data.values);
  });
export const adminDelete = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ resource, id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await requireStaff(asClient(context.supabase));
    return deleteRow(asClient(context.supabase), data.resource, data.id);
  });
export const adminOrders = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ page: z.number().int().min(1).default(1), status: z.string().max(20).optional() }).parse(d))
  .handler(async ({ data, context }) => {
    await requireStaff(asClient(context.supabase));
    return listOrders(asClient(context.supabase), data.page, data.status);
  });
export const adminUpdateOrder = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      id: z.string().uuid(), status: z.string().max(20).optional(), payment_status: z.string().max(20).optional(),
      delivery_fee: z.number().int().min(0).max(1_000_000).optional(), note: z.string().max(300).optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await requireStaff(asClient(context.supabase));
    return updateOrder(asClient(context.supabase), data.id, data);
  });
export const adminPrescriptionUrl = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await requireStaff(asClient(context.supabase));
    return { url: await prescriptionFileUrl(data.id) };
  });
export const adminUpload = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d) => {
    if (!(d instanceof FormData)) throw new Error("Invalid form");
    const file = d.get("file");
    if (!(file instanceof File)) throw new Error("Choose an image");
    return { file };
  })
  .handler(async ({ data, context }) => {
    await requireStaff(asClient(context.supabase), true);
    return uploadMedia(data.file);
  });
export const adminTeam = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  await requireStaff(asClient(context.supabase), true);
  return loadTeam(asClient(context.supabase));
});
export const adminRevoke = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await requireStaff(asClient(context.supabase), true);
    return revokeRole(asClient(context.supabase), data.id, context.userId);
  });
export const adminRemoveSamples = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  await requireStaff(asClient(context.supabase), true);
  return removeSamples(asClient(context.supabase));
});
export const adminSaveSettings = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ values: z.record(z.string(), z.unknown()) }).parse(d))
  .handler(async ({ data, context }) => {
    await requireStaff(asClient(context.supabase), true);
    return saveSettings(asClient(context.supabase), data.values);
  });
