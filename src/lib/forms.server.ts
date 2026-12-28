import { db, optionalUserId, tellOwner } from "./db.server";
import { normalizeKenyanPhone } from "./format";

export interface ContactInput { name: string; phone?: string | undefined; email?: string | undefined; subject?: string | undefined; message: string; trap?: string | undefined }

export async function saveContact(input: ContactInput): Promise<{ ok: boolean; message: string }> {
  if (!input.phone?.trim() && !input.email?.trim()) return { ok: false, message: "Add a phone number or email so we can reply." };
  const id = crypto.randomUUID();
  const { error } = await db().from("contact_submissions").insert({
    id, name: input.name.trim(), phone: input.phone?.trim() || null, email: input.email?.trim() || null,
    subject: input.subject?.trim() || null, message: input.message.trim(),
  });
  if (error) {
    console.error("Contact form failed", error);
    return { ok: false, message: "We could not send your message. Please try again." };
  }
  if (!input.trap) {
    await tellOwner("New contact form message", `Name: ${input.name}\nPhone: ${input.phone ?? "-"}\nEmail: ${input.email ?? "-"}\nSubject: ${input.subject ?? "-"}\n\n${input.message}`, `contact-${id}`, input.email);
  }
  return { ok: true, message: "Thank you. Your message has reached our team." };
}

const ALLOWED = new Map([["image/jpeg", "jpg"], ["image/png", "png"], ["image/webp", "webp"], ["application/pdf", "pdf"]]);

export interface PrescriptionInput { name: string; phone: string; email?: string | undefined; lens_interest?: string | undefined; notes?: string | undefined; file: File }

export async function savePrescription(input: PrescriptionInput): Promise<{ ok: boolean; message: string; reference?: string }> {
  const phone = normalizeKenyanPhone(input.phone);
  if (!phone) return { ok: false, message: "Enter a valid Kenyan mobile number, for example 0712 345 678." };
  const ext = ALLOWED.get(input.file.type);
  if (!ext) return { ok: false, message: "Upload a photo (JPG, PNG, WebP) or a PDF of your prescription." };
  if (input.file.size > 10 * 1024 * 1024) return { ok: false, message: "The file is larger than 10 MB." };
  if (input.file.size === 0) return { ok: false, message: "The file is empty." };
  const id = crypto.randomUUID();
  const path = `${new Date().toISOString().slice(0, 7)}/${id}.${ext}`;
  const upload = await db().storage.from("prescriptions").upload(path, input.file, { contentType: input.file.type });
  if (upload.error) {
    console.error("Prescription upload failed", upload.error);
    return { ok: false, message: "We could not upload the file. Please try again." };
  }
  const reference = `RX-${id.slice(0, 8).toUpperCase()}`;
  const userId = await optionalUserId();
  const { error } = await db().from("prescription_requests").insert({
    id, reference, user_id: userId, name: input.name.trim(), phone, email: input.email?.trim() || null,
    lens_interest: input.lens_interest?.trim() || null, notes: input.notes?.trim() || null, file_path: path,
  });
  if (error) {
    await db().storage.from("prescriptions").remove([path]);
    console.error("Prescription request failed", error);
    return { ok: false, message: "We could not save your request. Please try again." };
  }
  await tellOwner(`New prescription quotation request ${reference}`, `${input.name} · +${phone}\nLens interest: ${input.lens_interest ?? "-"}\n\n${input.notes ?? ""}\n\nOpen the admin area to view the prescription.`, `rx-${id}`, input.email);
  return { ok: true, message: "We have your prescription and will send you a quotation.", reference };
}
