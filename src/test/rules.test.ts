import { describe, expect, it } from "vitest";
import { formatKES, normalizeKenyanPhone } from "@/lib/format";
import { computeTotals, promoProblem, type PromoRule } from "@/lib/pricing";
import { availableSlots, canModifyAppointment, daySlots } from "@/lib/slots";
import { recommendFrames } from "@/lib/frame-finder";

describe("Kenyan phone numbers", () => {
  it("accepts local and international mobile formats", () => {
    expect(normalizeKenyanPhone("0796 409 585")).toBe("254796409585");
    expect(normalizeKenyanPhone("+254796409585")).toBe("254796409585");
    expect(normalizeKenyanPhone("254110123456")).toBe("254110123456");
  });
  it("rejects numbers that are not Kenyan mobiles", () => {
    expect(normalizeKenyanPhone("0201234567")).toBeNull();
    expect(normalizeKenyanPhone("079640958")).toBeNull();
    expect(normalizeKenyanPhone("+447911123456")).toBeNull();
  });
});

describe("prices", () => {
  it("shows Kenyan Shillings", () => expect(formatKES(4500)).toBe("KES 4,500"));
  const settings = { delivery_fee_nairobi: 300, delivery_fee_thika: 200, delivery_fee_other: null, free_delivery_threshold: 10000 };
  const promo: PromoRule = { code: "DEW10", discount_type: "percent", value: 10, min_spend: 2000, max_uses: 5, used_count: 0, starts_at: null, ends_at: null, is_active: true };
  it("adds the delivery fee for the chosen area and nothing for pickup", () => {
    expect(computeTotals([{ unit_price: 4000, quantity: 1 }], null, "delivery", "nairobi", settings).total).toBe(4300);
    expect(computeTotals([{ unit_price: 4000, quantity: 1 }], null, "pickup", null, settings).total).toBe(4000);
  });
  it("leaves the fee unconfirmed when the owner has not set one", () => {
    const t = computeTotals([{ unit_price: 4000, quantity: 1 }], null, "delivery", "other", settings);
    expect(t.deliveryFee).toBeNull();
    expect(t.total).toBe(4000);
  });
  it("applies a percentage code and free delivery over the threshold", () => {
    const t = computeTotals([{ unit_price: 6000, quantity: 2 }], promo, "delivery", "nairobi", settings);
    expect(t).toEqual({ subtotal: 12000, discount: 1200, deliveryFee: 0, total: 10800 });
  });
  it("refuses a code below its minimum spend, expired or used up", () => {
    const now = new Date("2026-12-28T10:00:00Z");
    expect(promoProblem(promo, 1500, now)).toMatch(/minimum spend/);
    expect(promoProblem({ ...promo, ends_at: "2026-12-01T00:00:00Z" }, 5000, now)).toMatch(/expired/);
    expect(promoProblem({ ...promo, used_count: 5 }, 5000, now)).toMatch(/fully used/);
    expect(promoProblem(promo, 5000, now)).toBeNull();
  });
});

describe("appointment slots", () => {
  const hours = { mon: ["09:00", "11:00"] as [string, string], sun: null };
  const now = new Date("2026-12-27T06:00:00Z"); // Sunday 09:00 in Nairobi
  it("fits visits inside opening hours", () => {
    expect(daySlots(hours, "2026-12-28", 30)).toEqual(["09:00", "09:30", "10:00", "10:30"]);
    expect(daySlots(hours, "2026-12-28", 45)).toEqual(["09:00", "09:30", "10:00"]);
    expect(daySlots(hours, "2026-12-27", 30)).toEqual([]);
  });
  it("hides slots that are full for the staff on duty", () => {
    const busy = [{ starts_at: "2026-12-28T06:00:00Z", ends_at: "2026-12-28T06:30:00Z" }];
    expect(availableSlots({ hours, date: "2026-12-28", duration: 30, busy, capacity: 1, now })).toEqual(["09:30", "10:00", "10:30"]);
    expect(availableSlots({ hours, date: "2026-12-28", duration: 30, busy, capacity: 2, now })).toHaveLength(4);
  });
  it("offers nothing in the past or on a closure day", () => {
    expect(availableSlots({ hours, date: "2026-12-21", duration: 30, busy: [], capacity: 1, now })).toEqual([]);
    expect(availableSlots({ hours, date: "2026-12-28", duration: 30, busy: [], capacity: 1, now, closed: true })).toEqual([]);
  });
  it("allows changes only before the cut-off", () => {
    const start = "2026-12-28T06:00:00Z";
    expect(canModifyAppointment(start, "booked", new Date("2026-12-28T03:00:00Z"), 2)).toBe(true);
    expect(canModifyAppointment(start, "booked", new Date("2026-12-28T05:00:00Z"), 2)).toBe(false);
    expect(canModifyAppointment(start, "cancelled", new Date("2026-12-27T03:00:00Z"), 2)).toBe(false);
  });
});

describe("frame finder", () => {
  const base = { frame_material: "acetate", face_shapes: [], price_kes: 5000, categorySlug: "eyeglasses", inStock: true };
  const products = [
    { ...base, id: "rect", frame_shape: "rectangle" },
    { ...base, id: "round", frame_shape: "round" },
    { ...base, id: "pricey", frame_shape: "square", price_kes: 20000 },
    { ...base, id: "gone", frame_shape: "rectangle", inStock: false },
  ];
  it("recommends angular frames for round faces, with reasons, within budget and in stock", () => {
    const result = recommendFrames({ face: "round", style: "classic", use: "everyday", maxPrice: 8000 }, products);
    expect(result.map((r) => r.product.id)).toEqual(["rect"]);
    expect(result[0]?.reasons.join(" ")).toMatch(/round faces/);
  });
});

describe("back-office permissions", () => {
  it("lets staff edit stock and handle requests, but keeps catalogue, settings and colours to admins", async () => {
    const { canWrite } = await import("@/lib/admin.server");
    const staff = { userId: "s", isAdmin: false };
    expect(canWrite(staff, "inventory", "update")).toBe(true);
    expect(canWrite(staff, "appointments", "update")).toBe(true);
    expect(canWrite(staff, "inventory", "create")).toBe(false);
    expect(canWrite(staff, "inventory", "delete")).toBe(false);
    expect(canWrite(staff, "products", "update")).toBe(false);
    expect(canWrite(staff, "branches", "update")).toBe(false);
    expect(canWrite(staff, "invitations", "create")).toBe(false);
    expect(canWrite({ userId: "a", isAdmin: true }, "products", "delete")).toBe(true);
  });
});
