export interface PromoRule {
  code: string; discount_type: "percent" | "fixed"; value: number; min_spend: number; max_uses: number | null;
  used_count: number; starts_at: string | null; ends_at: string | null; is_active: boolean; description?: string | null;
}
export interface DeliverySettings {
  delivery_fee_nairobi: number | null; delivery_fee_thika: number | null; delivery_fee_other: number | null;
  free_delivery_threshold: number | null;
}
export type Fulfilment = "delivery" | "pickup" | "reservation";
export type DeliveryArea = "nairobi" | "thika" | "other";

/** Why a promo code cannot be used, or null when it applies. */
export function promoProblem(promo: PromoRule | null, subtotal: number, now: Date): string | null {
  if (!promo || !promo.is_active) return "That code is not valid.";
  if (promo.starts_at && new Date(promo.starts_at) > now) return "That code is not active yet.";
  if (promo.ends_at && new Date(promo.ends_at) < now) return "That code has expired.";
  if (promo.max_uses !== null && promo.used_count >= promo.max_uses) return "That code has been fully used.";
  if (subtotal < promo.min_spend) return `That code needs a minimum spend of KES ${promo.min_spend.toLocaleString("en-KE")}.`;
  return null;
}

export function promoDiscount(promo: PromoRule, subtotal: number): number {
  const raw = promo.discount_type === "percent" ? Math.floor((subtotal * Math.min(promo.value, 100)) / 100) : promo.value;
  return Math.max(0, Math.min(raw, subtotal));
}

/**
 * Delivery fee in KES. Returns null when the owner has not set a fee for the area yet:
 * the order is still accepted and the team confirms the fee with the customer.
 */
export function deliveryFee(fulfilment: Fulfilment, area: DeliveryArea | null, goodsTotal: number, s: DeliverySettings): number | null {
  if (fulfilment !== "delivery") return 0;
  if (s.free_delivery_threshold !== null && goodsTotal >= s.free_delivery_threshold) return 0;
  if (area === "nairobi") return s.delivery_fee_nairobi;
  if (area === "thika") return s.delivery_fee_thika;
  return s.delivery_fee_other;
}

export interface Totals { subtotal: number; discount: number; deliveryFee: number | null; total: number }

export function computeTotals(
  lines: { unit_price: number; quantity: number }[], promo: PromoRule | null, fulfilment: Fulfilment,
  area: DeliveryArea | null, settings: DeliverySettings,
): Totals {
  const subtotal = lines.reduce((sum, l) => sum + l.unit_price * l.quantity, 0);
  const discount = promo ? promoDiscount(promo, subtotal) : 0;
  const fee = deliveryFee(fulfilment, area, subtotal - discount, settings);
  return { subtotal, discount, deliveryFee: fee, total: subtotal - discount + (fee ?? 0) };
}
