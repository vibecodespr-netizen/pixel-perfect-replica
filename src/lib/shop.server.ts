import { db, isUuid, optionalUserId, publicOrigin, tellOwner } from "./db.server";
import { loadCartLines, loadSiteData } from "./catalog.server";
import { mpesaConfig, stkPush } from "./mpesa.server";
import { computeTotals, promoProblem, type DeliveryArea, type Fulfilment, type PromoRule } from "./pricing";
import { formatKES, normalizeKenyanPhone } from "./format";
import { normalizeImageUrl } from "./image-normalizer";
import type { OrderView } from "./types";

export interface PlaceOrderInput {
  items: { variant_id: string; quantity: number }[];
  customer_name: string; phone: string; email?: string | undefined;
  fulfilment: Fulfilment; branch_id?: string | undefined; delivery_area?: DeliveryArea | undefined;
  delivery_address?: string | undefined; payment_method: "mpesa" | "pay_on_pickup" | "pay_on_delivery";
  promo_code?: string | undefined; notes?: string | undefined;
}
export type PlaceOrderResult =
  | { ok: true; order_number: string; token: string; payment_message: string | null }
  | { ok: false; message: string };

async function findPromo(code: string): Promise<PromoRule | null> {
  const { data } = await db().from("promotions").select("*").eq("code", code.trim().toUpperCase()).maybeSingle();
  return (data as PromoRule | null) ?? null;
}

export async function checkPromo(code: string, subtotal: number): Promise<{ ok: boolean; message: string; promo: PromoRule | null }> {
  const promo = await findPromo(code);
  const problem = promoProblem(promo, subtotal, new Date());
  if (problem || !promo) return { ok: false, message: problem ?? "That code is not valid.", promo: null };
  return { ok: true, message: promo.description ?? "Code applied.", promo };
}

export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  const phone = normalizeKenyanPhone(input.phone);
  if (!phone) return { ok: false, message: "Enter a valid Kenyan mobile number, for example 0712 345 678." };
  const lines = await loadCartLines(input.items.map((i) => i.variant_id));
  const priced: { variant_id: string; product_id: string; name: string; variant_name: string; image: string | null; unit_price: number; quantity: number }[] = [];
  for (const item of input.items) {
    const line = lines.find((l) => l.variant_id === item.variant_id);
    if (!line) return { ok: false, message: "An item in your cart is no longer available. Please review your cart." };
    if (line.unit_price === null) return { ok: false, message: `${line.name} is priced on request and cannot be ordered online yet.` };
    if (line.stock < item.quantity) return { ok: false, message: `Only ${line.stock} of ${line.name} (${line.variant_name}) left in stock.` };
    priced.push({ variant_id: line.variant_id, product_id: line.product_id, name: line.name, variant_name: line.variant_name, image: line.image, unit_price: line.unit_price, quantity: item.quantity });
  }
  if (priced.length === 0) return { ok: false, message: "Your cart is empty." };

  const site = await loadSiteData();
  const isDelivery = input.fulfilment === "delivery";
  if (isDelivery && (!input.delivery_area || !input.delivery_address?.trim())) return { ok: false, message: "Add your delivery area and address." };
  if (!isDelivery && !site.branches.some((b) => b.id === input.branch_id)) return { ok: false, message: "Choose a branch." };
  let method = input.payment_method;
  if (input.fulfilment === "reservation") method = "pay_on_pickup";
  if (method === "mpesa" && !mpesaConfig()) return { ok: false, message: "M-Pesa payment is not available yet. Choose another way to pay." };
  if (method === "pay_on_delivery" && !isDelivery) method = "pay_on_pickup";
  if (method === "pay_on_pickup" && isDelivery) method = "pay_on_delivery";

  let promo: PromoRule | null = null;
  if (input.promo_code?.trim()) {
    const subtotal = priced.reduce((s, l) => s + l.unit_price * l.quantity, 0);
    const check = await checkPromo(input.promo_code, subtotal);
    if (!check.ok) return { ok: false, message: check.message };
    promo = check.promo;
  }
  const totals = computeTotals(priced, promo, input.fulfilment, isDelivery ? (input.delivery_area ?? null) : null, site.settings);
  const userId = await optionalUserId();

  const { data, error } = await db().rpc("create_order", {
    _order: {
      user_id: userId ?? "", customer_name: input.customer_name.trim(), phone, email: input.email?.trim() ?? "",
      fulfilment: input.fulfilment, branch_id: isDelivery ? "" : (input.branch_id ?? ""),
      delivery_area: isDelivery ? (input.delivery_area ?? "") : "", delivery_address: isDelivery ? (input.delivery_address?.trim() ?? "") : "",
      subtotal: totals.subtotal, discount: totals.discount, delivery_fee: totals.deliveryFee === null ? "" : totals.deliveryFee,
      total: totals.total, promo_code: promo?.code ?? "", payment_method: method, notes: input.notes?.trim() ?? "",
    },
    _items: priced,
  });
  if (error || !data) {
    const out = /OUT_OF_STOCK:(.*)/.exec(error?.message ?? "");
    if (out) return { ok: false, message: `${out[1]} has just sold out. Please update your cart.` };
    console.error("Order failed", error);
    return { ok: false, message: "We could not place your order. Please try again." };
  }
  const order = data as { id: string; order_number: string; access_token: string };

  await tellOwner(
    `New ${input.fulfilment === "reservation" ? "in-store reservation" : "order"} ${order.order_number}`,
    [`${input.customer_name} · +${phone}`, `Type: ${input.fulfilment}`, `Payment: ${method}`, "",
      ...priced.map((l) => `${l.quantity} × ${l.name} (${l.variant_name}) — ${formatKES(l.unit_price)}`), "",
      `Total: ${formatKES(totals.total)}${totals.deliveryFee === null ? " + delivery fee to confirm" : ""}`].join("\n"),
    `order-${order.id}`, input.email,
  );

  let paymentMessage: string | null = null;
  if (method === "mpesa") paymentMessage = (await startMpesa(order.id, order.order_number, totals.total, phone)).message;
  return { ok: true, order_number: order.order_number, token: order.access_token, payment_message: paymentMessage };
}

async function startMpesa(orderId: string, orderNumber: string, amount: number, phone: string): Promise<{ ok: boolean; message: string }> {
  const origin = publicOrigin();
  if (!origin) return { ok: false, message: "M-Pesa prompts can only be sent from the live site." };
  const result = await stkPush({ amount, phone, reference: orderNumber, origin });
  if (!result.ok) {
    await db().from("payments").insert({ order_id: orderId, method: "mpesa", amount, phone, status: "failed", result_desc: result.message });
    await db().from("orders").update({ payment_status: "failed" }).eq("id", orderId);
    return { ok: false, message: result.message };
  }
  await db().from("payments").insert({ order_id: orderId, method: "mpesa", amount, phone, status: "pending", mpesa_checkout_request_id: result.checkoutRequestId });
  await db().from("orders").update({ payment_status: "pending" }).eq("id", orderId);
  return { ok: true, message: `We sent an M-Pesa prompt to +${phone}. Enter your PIN to pay.` };
}

export async function retryMpesa(orderNumber: string, token: string, phoneInput: string): Promise<{ ok: boolean; message: string }> {
  const phone = normalizeKenyanPhone(phoneInput);
  if (!phone) return { ok: false, message: "Enter a valid Kenyan mobile number." };
  if (!isUuid(token)) return { ok: false, message: "Order not found." };
  const { data: order } = await db().from("orders").select("id, order_number, total, payment_status, status, payment_method")
    .eq("order_number", orderNumber).eq("access_token", token).maybeSingle();
  if (!order) return { ok: false, message: "Order not found." };
  if (order.payment_status === "paid") return { ok: false, message: "This order is already paid." };
  if (order.status === "cancelled") return { ok: false, message: "This order was cancelled." };
  if (!mpesaConfig()) return { ok: false, message: "M-Pesa payment is not available yet." };
  await db().from("orders").update({ payment_method: "mpesa" }).eq("id", order.id);
  return startMpesa(order.id, order.order_number, order.total, phone);
}

export async function loadOrder(orderNumber: string, token: string): Promise<OrderView | null> {
  if (!isUuid(token)) return null;
  const { data } = await db().from("orders")
    .select("*, branch:branches(name), items:order_items(name, variant_name, image, unit_price, quantity), events:order_events(status, note, created_at)")
    .eq("order_number", orderNumber).eq("access_token", token).maybeSingle();
  if (!data) return null;
  return {
    order_number: data.order_number, created_at: data.created_at, status: data.status, payment_status: data.payment_status,
    payment_method: data.payment_method, fulfilment: data.fulfilment, customer_name: data.customer_name, phone: data.phone,
    delivery_area: data.delivery_area, delivery_address: data.delivery_address, branch_name: data.branch?.name ?? null,
    subtotal: data.subtotal, discount: data.discount, delivery_fee: data.delivery_fee, total: data.total,
    items: ((data.items ?? []) as { image?: string | null }[]).map((item) => ({ ...item, image: item.image ? normalizeImageUrl(item.image) : item.image ?? null })) as OrderView["items"],
    events: ((data.events ?? []) as OrderView["events"]).sort((a, b) => a.created_at.localeCompare(b.created_at)),
  };
}

/** Lets a customer find their order with its number and the phone number used at checkout. */
export async function findOrderToken(orderNumber: string, phoneInput: string): Promise<string | null> {
  const phone = normalizeKenyanPhone(phoneInput);
  if (!phone) return null;
  const { data } = await db().from("orders").select("access_token").eq("order_number", orderNumber.trim().toUpperCase()).eq("phone", phone).maybeSingle();
  return data?.access_token ?? null;
}

/** Handles Safaricom's payment result. Matches on the checkout request id we stored when the prompt was sent. */
export async function recordMpesaCallback(body: unknown): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cb = (body as any)?.Body?.stkCallback;
  const requestId = typeof cb?.CheckoutRequestID === "string" ? cb.CheckoutRequestID : null;
  if (!requestId) return;
  const { data: payment } = await db().from("payments").select("id, order_id, status, amount").eq("mpesa_checkout_request_id", requestId).maybeSingle();
  if (!payment || payment.status === "paid") return;
  const { data: order } = await db().from("orders").select("status").eq("id", payment.order_id).maybeSingle();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const items: any[] = cb.CallbackMetadata?.Item ?? [];
  const receipt = items.find((i) => i.Name === "MpesaReceiptNumber")?.Value ?? null;
  const paidAmount = Number(items.find((i) => i.Name === "Amount")?.Value ?? 0);
  const paid = Number(cb.ResultCode) === 0 && paidAmount >= payment.amount;
  const cancelled = order?.status === "cancelled";
  await db().from("payments").update({
    status: paid ? "paid" : "failed", mpesa_receipt: receipt,
    result_desc: (cancelled && paid ? "Order cancelled before payment — refund required. " : "") + String(cb.ResultDesc ?? "").slice(0, 250),
    raw: cb, updated_at: new Date().toISOString(),
  }).eq("id", payment.id);
  // A cancelled order has already had its stock returned, so a late successful payment must not re-open it.
  if (cancelled) {
    if (paid) {
      await db().from("order_events").insert({ order_id: payment.order_id, status: "cancelled", note: `Late M-Pesa payment received (${receipt ?? "no receipt"}) after cancellation — refund required.` });
      await tellOwner("Refund needed: late M-Pesa payment", `KES ${paidAmount} (${receipt ?? "no receipt"}) arrived after an order was cancelled. Please refund the customer.`, `mpesa-late-${payment.id}`);
    }
    return;
  }
  await db().from("orders").update({ payment_status: paid ? "paid" : "failed", ...(paid ? { status: "confirmed" } : {}) }).eq("id", payment.order_id);
  if (paid) await db().from("order_events").insert({ order_id: payment.order_id, status: "confirmed", note: `M-Pesa payment received (${receipt ?? "no receipt"})` });
}
