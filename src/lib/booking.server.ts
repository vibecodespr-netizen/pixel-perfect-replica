import { db, isUuid, optionalUserId, tellOwner } from "./db.server";
import { formatDateTime, normalizeKenyanPhone } from "./format";
import { availableSlots, canModifyAppointment, dayKeyOf, toInstant } from "./slots";
import type { AppointmentView, BranchHours } from "./types";

async function slotContext(branchId: string, serviceId: string, date: string, excludeId?: string) {
  if (!isUuid(branchId) || !isUuid(serviceId) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const dayStart = toInstant(date, "00:00").toISOString();
  const dayEnd = new Date(toInstant(date, "00:00").getTime() + 86_400_000).toISOString();
  const [branch, service, staff, closure, busy] = await Promise.all([
    db().from("branches").select("id, name, hours, hours_confirmed").eq("id", branchId).eq("is_active", true).maybeSingle(),
    db().from("services").select("id, name, duration_minutes").eq("id", serviceId).eq("is_active", true).maybeSingle(),
    db().from("staff_members").select("working_days").eq("branch_id", branchId).eq("is_active", true),
    db().from("branch_closures").select("id").eq("branch_id", branchId).eq("closed_on", date).limit(1),
    db().from("appointments").select("id, starts_at, ends_at").eq("branch_id", branchId).in("status", ["booked", "confirmed"]).lt("starts_at", dayEnd).gt("ends_at", dayStart),
  ]);
  if (!branch.data || !service.data) return null;
  const team = (staff.data ?? []) as { working_days: string[] }[];
  // With no staff set up yet the branch takes one visit at a time; otherwise one per staff member on duty.
  const capacity = team.length === 0 ? 1 : team.filter((s) => s.working_days.includes(dayKeyOf(date))).length;
  return {
    branch: branch.data as { id: string; name: string; hours: BranchHours; hours_confirmed: boolean },
    service: service.data as { id: string; name: string; duration_minutes: number },
    capacity, closed: (closure.data ?? []).length > 0 || capacity === 0,
    busy: ((busy.data ?? []) as { id: string; starts_at: string; ends_at: string }[]).filter((b) => b.id !== excludeId),
  };
}

export async function loadAvailability(branchId: string, serviceId: string, date: string, excludeRef?: string): Promise<string[]> {
  let excludeId: string | undefined;
  if (excludeRef) {
    const { data } = await db().from("appointments").select("id").eq("reference", excludeRef).maybeSingle();
    excludeId = data?.id;
  }
  const ctx = await slotContext(branchId, serviceId, date, excludeId);
  if (!ctx || !ctx.branch.hours_confirmed) return [];
  return availableSlots({ hours: ctx.branch.hours, date, duration: ctx.service.duration_minutes, busy: ctx.busy, capacity: ctx.capacity, now: new Date(), closed: ctx.closed });
}

export interface BookInput {
  branch_id: string; service_id: string; date: string; time: string; customer_name: string; phone: string;
  email?: string | undefined; notes?: string | undefined;
}
export type BookResult = { ok: true; reference: string; token: string } | { ok: false; message: string };

export async function bookAppointment(input: BookInput): Promise<BookResult> {
  const phone = normalizeKenyanPhone(input.phone);
  if (!phone) return { ok: false, message: "Enter a valid Kenyan mobile number, for example 0712 345 678." };
  const ctx = await slotContext(input.branch_id, input.service_id, input.date);
  if (!ctx) return { ok: false, message: "Choose a branch and service." };
  if (!ctx.branch.hours_confirmed) return { ok: false, message: "Online booking is not open for this branch yet. Please call or WhatsApp us." };
  const open = availableSlots({ hours: ctx.branch.hours, date: input.date, duration: ctx.service.duration_minutes, busy: ctx.busy, capacity: ctx.capacity, now: new Date(), closed: ctx.closed });
  if (!open.includes(input.time)) return { ok: false, message: "That time has just been taken. Please pick another slot." };
  const start = toInstant(input.date, input.time);
  const end = new Date(start.getTime() + ctx.service.duration_minutes * 60_000);
  const userId = await optionalUserId();
  const { data, error } = await db().rpc("book_appointment", {
    _data: {
      user_id: userId ?? "", branch_id: input.branch_id, service_id: input.service_id, starts_at: start.toISOString(), ends_at: end.toISOString(),
      customer_name: input.customer_name.trim(), phone, email: input.email?.trim() ?? "", notes: input.notes?.trim() ?? "",
    },
    _capacity: ctx.capacity,
  });
  if (error || !data) {
    if (error?.message.includes("SLOT_TAKEN")) return { ok: false, message: "That time has just been taken. Please pick another slot." };
    console.error("Booking failed", error);
    return { ok: false, message: "We could not save your booking. Please try again." };
  }
  const booked = data as { id: string; reference: string; manage_token: string };
  await tellOwner(
    `New appointment ${booked.reference}`,
    `${input.customer_name} · +${phone}\n${ctx.service.name}\n${ctx.branch.name}\n${formatDateTime(start.toISOString())}${input.notes ? `\n\nNotes: ${input.notes}` : ""}`,
    `appointment-${booked.id}`, input.email,
  );
  return { ok: true, reference: booked.reference, token: booked.manage_token };
}

async function findAppointment(reference: string, token: string) {
  if (!isUuid(token)) return null;
  const { data } = await db().from("appointments")
    .select("id, reference, starts_at, ends_at, status, customer_name, branch_id, service_id, branch:branches(name), service:services(name, duration_minutes)")
    .eq("reference", reference).eq("manage_token", token).maybeSingle();
  return data;
}
async function cutoffHours(): Promise<number> {
  const { data } = await db().from("site_settings").select("appointment_cutoff_hours").eq("id", 1).maybeSingle();
  return data?.appointment_cutoff_hours ?? 2;
}

export async function loadAppointment(reference: string, token: string): Promise<AppointmentView | null> {
  const a = await findAppointment(reference, token);
  if (!a) return null;
  return {
    reference: a.reference, starts_at: a.starts_at, ends_at: a.ends_at, status: a.status, customer_name: a.customer_name,
    branch_id: a.branch_id, service_id: a.service_id,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    branch_name: (a.branch as any)?.name ?? "", service_name: (a.service as any)?.name ?? "",
    can_modify: canModifyAppointment(a.starts_at, a.status, new Date(), await cutoffHours()),
  };
}

export async function cancelAppointment(reference: string, token: string): Promise<{ ok: boolean; message: string }> {
  const a = await findAppointment(reference, token);
  if (!a) return { ok: false, message: "Appointment not found." };
  const hours = await cutoffHours();
  if (!canModifyAppointment(a.starts_at, a.status, new Date(), hours)) return { ok: false, message: `Appointments can be changed up to ${hours} hours before the visit. Please call or WhatsApp us.` };
  const { error } = await db().from("appointments").update({ status: "cancelled" }).eq("id", a.id);
  if (error) return { ok: false, message: "We could not cancel the appointment. Please try again." };
  await tellOwner(`Appointment ${a.reference} cancelled`, `${a.customer_name} cancelled their visit on ${formatDateTime(a.starts_at)}.`, `appointment-cancel-${a.id}`);
  return { ok: true, message: "Your appointment has been cancelled." };
}

export async function rescheduleAppointment(reference: string, token: string, date: string, time: string): Promise<{ ok: boolean; message: string }> {
  const a = await findAppointment(reference, token);
  if (!a) return { ok: false, message: "Appointment not found." };
  const hours = await cutoffHours();
  if (!canModifyAppointment(a.starts_at, a.status, new Date(), hours)) return { ok: false, message: `Appointments can be changed up to ${hours} hours before the visit. Please call or WhatsApp us.` };
  const ctx = await slotContext(a.branch_id, a.service_id, date, a.id);
  if (!ctx) return { ok: false, message: "That branch or service is no longer available." };
  if (!ctx.branch.hours_confirmed) return { ok: false, message: "Online rescheduling is not open for this branch yet. Please call or WhatsApp us." };
  const open = availableSlots({ hours: ctx.branch.hours, date, duration: ctx.service.duration_minutes, busy: ctx.busy, capacity: ctx.capacity, now: new Date(), closed: ctx.closed });
  if (!open.includes(time)) return { ok: false, message: "That time is not available. Please pick another slot." };
  const start = toInstant(date, time);
  const end = new Date(start.getTime() + ctx.service.duration_minutes * 60_000);
  const { error } = await db().rpc("book_appointment", {
    _data: { branch_id: a.branch_id, starts_at: start.toISOString(), ends_at: end.toISOString() }, _capacity: ctx.capacity, _exclude: a.id,
  });
  if (error) return { ok: false, message: error.message.includes("SLOT_TAKEN") ? "That time has just been taken. Please pick another slot." : "We could not move the appointment. Please try again." };
  await tellOwner(`Appointment ${a.reference} moved`, `${a.customer_name} moved their visit to ${formatDateTime(start.toISOString())}.`, `appointment-move-${a.id}-${start.toISOString()}`);
  return { ok: true, message: `Your appointment is now on ${formatDateTime(start.toISOString())}.` };
}
