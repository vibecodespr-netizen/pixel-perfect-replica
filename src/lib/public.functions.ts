import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { loadBlogPost, loadBlogPosts, loadCartLines, loadProduct, loadProducts, loadSiteData } from "./catalog.server";
import { safeSiteData } from "./site-fallback";
import { checkPromo, findOrderToken, loadOrder, placeOrder, retryMpesa } from "./shop.server";
import { bookAppointment, cancelAppointment, loadAppointment, loadAvailability, rescheduleAppointment } from "./booking.server";
import { saveContact, savePrescription } from "./forms.server";
import { mpesaConfig } from "./mpesa.server";

const short = (max: number) => z.string().trim().max(max);
const name = z.string().trim().min(2, "Enter your name").max(100);
const optionalEmail = z.union([z.literal(""), z.string().trim().email("Enter a valid email").max(255)]).optional();

export const getSiteData = createServerFn({ method: "GET" }).handler(() => safeSiteData(loadSiteData));

export const getProducts = createServerFn({ method: "GET" })
  .inputValidator((d) =>
    z.object({
      category: short(60).optional(), q: short(60).optional(), shape: short(30).optional(), gender: short(20).optional(),
      material: short(30).optional(), min: z.number().int().min(0).optional(), max: z.number().int().min(0).optional(),
      stock: z.boolean().optional(), sort: short(20).optional(), page: z.number().int().min(1).max(500).optional(),
      featured: z.boolean().optional(), pageSize: z.number().int().min(1).max(200).optional(),
    }).parse(d ?? {}),
  )
  .handler(({ data }) => loadProducts(data));

export const getProduct = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ slug: z.string().max(120) }).parse(d))
  .handler(({ data }) => loadProduct(data.slug));

export const getCartLines = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ ids: z.array(z.string().uuid()).max(50) }).parse(d))
  .handler(({ data }) => loadCartLines(data.ids));

export const getBlogPosts = createServerFn({ method: "GET" }).handler(() => loadBlogPosts());
export const getBlogPost = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ slug: z.string().max(120) }).parse(d))
  .handler(({ data }) => loadBlogPost(data.slug));

export const getCheckoutConfig = createServerFn({ method: "GET" }).handler(() => ({ mpesaEnabled: mpesaConfig() !== null }));

export const applyPromo = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ code: z.string().trim().min(1).max(40), subtotal: z.number().int().min(0) }).parse(d))
  .handler(async ({ data }) => {
    const result = await checkPromo(data.code, data.subtotal);
    return { ok: result.ok, message: result.message, promo: result.promo };
  });

export const createOrder = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({
      items: z.array(z.object({ variant_id: z.string().uuid(), quantity: z.number().int().min(1).max(10) })).min(1).max(30),
      customer_name: name, phone: z.string().trim().min(9).max(20), email: optionalEmail,
      fulfilment: z.enum(["delivery", "pickup", "reservation"]), branch_id: z.string().uuid().optional(),
      delivery_area: z.enum(["nairobi", "thika", "other"]).optional(), delivery_address: short(400).optional(),
      payment_method: z.enum(["mpesa", "pay_on_pickup", "pay_on_delivery"]), promo_code: short(40).optional(), notes: short(500).optional(),
    }).parse(d),
  )
  .handler(({ data }) => placeOrder(data));

const orderKey = z.object({ orderNumber: z.string().max(30), token: z.string().max(60) });
export const getOrder = createServerFn({ method: "GET" }).inputValidator((d) => orderKey.parse(d)).handler(({ data }) => loadOrder(data.orderNumber, data.token));
export const findOrder = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ orderNumber: z.string().trim().min(3).max(30), phone: z.string().trim().min(9).max(20) }).parse(d))
  .handler(async ({ data }) => ({ token: await findOrderToken(data.orderNumber, data.phone) }));
export const payWithMpesa = createServerFn({ method: "POST" })
  .inputValidator((d) => orderKey.extend({ phone: z.string().trim().min(9).max(20) }).parse(d))
  .handler(({ data }) => retryMpesa(data.orderNumber, data.token, data.phone));

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const time = z.string().regex(/^\d{2}:\d{2}$/);
export const getAvailability = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ branchId: z.string().max(40), serviceId: z.string().max(40), date: day, excludeRef: z.string().max(30).optional() }).parse(d))
  .handler(({ data }) => loadAvailability(data.branchId, data.serviceId, data.date, data.excludeRef));
export const createAppointment = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({
      branch_id: z.string().uuid(), service_id: z.string().uuid(), date: day, time, customer_name: name,
      phone: z.string().trim().min(9).max(20), email: optionalEmail, notes: short(500).optional(),
    }).parse(d),
  )
  .handler(({ data }) => bookAppointment(data));
const apptKey = z.object({ reference: z.string().max(30), token: z.string().max(60) });
export const getAppointment = createServerFn({ method: "GET" }).inputValidator((d) => apptKey.parse(d)).handler(({ data }) => loadAppointment(data.reference, data.token));
export const moveAppointment = createServerFn({ method: "POST" })
  .inputValidator((d) => apptKey.extend({ date: day, time }).parse(d))
  .handler(({ data }) => rescheduleAppointment(data.reference, data.token, data.date, data.time));
export const cancelAppointmentFn = createServerFn({ method: "POST" }).inputValidator((d) => apptKey.parse(d)).handler(({ data }) => cancelAppointment(data.reference, data.token));

export const sendContact = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({
      name, phone: short(20).optional(), email: optionalEmail, subject: short(150).optional(),
      message: z.string().trim().min(5, "Write a short message").max(2000), trap: short(200).optional(),
    }).parse(d),
  )
  .handler(({ data }) => saveContact(data));

export const sendPrescription = createServerFn({ method: "POST" })
  .inputValidator((d) => {
    if (!(d instanceof FormData)) throw new Error("Invalid form");
    const file = d.get("file");
    if (!(file instanceof File)) throw new Error("Attach your prescription");
    const text = (key: string) => { const v = d.get(key); return typeof v === "string" ? v : ""; };
    const fields = z.object({ name, phone: z.string().trim().min(9).max(20), email: optionalEmail, lens_interest: short(120).optional(), notes: short(1000).optional() })
      .parse({ name: text("name"), phone: text("phone"), email: text("email"), lens_interest: text("lens_interest"), notes: text("notes") });
    return { ...fields, file };
  })
  .handler(({ data }) => savePrescription(data));
