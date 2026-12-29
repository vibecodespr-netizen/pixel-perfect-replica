// One description of each back-office list: drives both the admin forms and the server-side checks.
export type FieldType =
  | "text" | "textarea" | "number" | "boolean" | "select" | "ref" | "tags" | "images" | "image"
  | "hours" | "datetime" | "date" | "color" | "days" | "slug";

export interface Field {
  key: string; label: string; type: FieldType; required?: boolean; options?: readonly string[];
  ref?: string; help?: string; list?: boolean; readOnly?: boolean; fallback?: unknown;
}
export interface Resource {
  table: string; title: string; singular: string; description: string; fields: Field[];
  canCreate: boolean; canDelete: boolean; orderBy: string; ascending?: boolean; labelKey: string;
  /** Column used when another table points at this resource (defaults to "id"). */
  idKey?: string; adminOnly: boolean;
}

const SHAPES = ["round", "oval", "rectangle", "square", "cat-eye", "aviator", "wayfarer", "geometric"] as const;
const FACES = ["oval", "round", "square", "heart", "diamond", "oblong"] as const;

export const RESOURCES = {
  products: {
    table: "products", title: "Products", singular: "product", labelKey: "name", adminOnly: true,
    description: "Frames, sunglasses, lenses and eye-care items shown in the shop. Add colours and stock from the Stock button on each row.",
    canCreate: true, canDelete: true, orderBy: "created_at",
    fields: [
      { key: "name", label: "Name", type: "text", required: true, list: true },
      { key: "slug", label: "Web address name", type: "slug", help: "Leave empty to create it from the name." },
      { key: "brand", label: "Brand", type: "text", list: true },
      { key: "category_id", label: "Category", type: "ref", ref: "categories", list: true },
      { key: "collection_id", label: "Collection", type: "ref", ref: "collections" },
      { key: "price_kes", label: "Price (KES)", type: "number", list: true, help: "Leave empty to show “Price on request”." },
      { key: "compare_at_price_kes", label: "Previous price (KES)", type: "number", help: "Shown crossed out when higher than the price." },
      { key: "description", label: "Description", type: "textarea" },
      { key: "images", label: "Photos", type: "images" },
      { key: "gender", label: "For", type: "select", options: ["unisex", "women", "men", "kids"], fallback: "unisex" },
      { key: "frame_shape", label: "Frame shape", type: "select", options: SHAPES },
      { key: "frame_material", label: "Frame material", type: "text" },
      { key: "rim_type", label: "Rim type", type: "select", options: ["full-rim", "semi-rimless", "rimless"] },
      { key: "face_shapes", label: "Suits face shapes", type: "tags", options: FACES, fallback: [] },
      { key: "lens_width_mm", label: "Lens width (mm)", type: "number" },
      { key: "bridge_width_mm", label: "Bridge width (mm)", type: "number" },
      { key: "temple_length_mm", label: "Temple length (mm)", type: "number" },
      { key: "is_featured", label: "Featured on the homepage", type: "boolean", fallback: false },
      { key: "is_sample", label: "Sample item (not real stock)", type: "boolean", fallback: false, list: true },
      { key: "is_active", label: "Visible in the shop", type: "boolean", fallback: true, list: true },
    ],
  },
  inventory: {
    table: "product_variants", title: "Inventory", singular: "colour", labelKey: "color_name", adminOnly: false,
    description: "Stock for every colour of every product.", canCreate: true, canDelete: true, orderBy: "stock", ascending: true,
    fields: [
      { key: "product_id", label: "Product", type: "ref", ref: "products", required: true, list: true },
      { key: "color_name", label: "Colour name", type: "text", required: true, list: true },
      { key: "color_hex", label: "Colour swatch", type: "color", fallback: "#1E293B", list: true },
      { key: "sku", label: "Stock code (SKU)", type: "text", list: true },
      { key: "stock", label: "In stock", type: "number", required: true, fallback: 0, list: true },
      { key: "is_active", label: "Available", type: "boolean", fallback: true, list: true },
    ],
  },
  categories: {
    table: "categories", title: "Categories", singular: "category", labelKey: "name", adminOnly: true,
    description: "The main groups customers browse by.", canCreate: true, canDelete: true, orderBy: "sort_order", ascending: true,
    fields: [
      { key: "name", label: "Name", type: "text", required: true, list: true },
      { key: "slug", label: "Web address name", type: "slug", list: true },
      { key: "description", label: "Description", type: "textarea" },
      { key: "sort_order", label: "Order", type: "number", fallback: 0, list: true },
      { key: "is_active", label: "Visible", type: "boolean", fallback: true, list: true },
    ],
  },
  collections: {
    table: "collections", title: "Collections", singular: "collection", labelKey: "name", adminOnly: true,
    description: "Curated ranges such as a seasonal edit.", canCreate: true, canDelete: true, orderBy: "sort_order", ascending: true,
    fields: [
      { key: "name", label: "Name", type: "text", required: true, list: true },
      { key: "slug", label: "Web address name", type: "slug", list: true },
      { key: "description", label: "Description", type: "textarea" },
      { key: "sort_order", label: "Order", type: "number", fallback: 0, list: true },
      { key: "is_active", label: "Visible", type: "boolean", fallback: true, list: true },
    ],
  },
  appointments: {
    table: "appointments", title: "Appointments", singular: "appointment", labelKey: "reference", adminOnly: false,
    description: "Every booking, newest visit first. Update the status as customers arrive.", canCreate: false, canDelete: false, orderBy: "starts_at",
    fields: [
      { key: "reference", label: "Reference", type: "text", readOnly: true, list: true },
      { key: "starts_at", label: "When", type: "datetime", readOnly: true, list: true },
      { key: "customer_name", label: "Customer", type: "text", readOnly: true, list: true },
      { key: "phone", label: "Phone", type: "text", readOnly: true, list: true },
      { key: "branch_id", label: "Branch", type: "ref", ref: "branches", readOnly: true, list: true },
      { key: "service_id", label: "Service", type: "ref", ref: "services", readOnly: true, list: true },
      { key: "staff_id", label: "Seen by", type: "ref", ref: "staff" },
      { key: "status", label: "Status", type: "select", options: ["booked", "confirmed", "completed", "cancelled", "no_show"], required: true, list: true },
      { key: "notes", label: "Notes", type: "textarea" },
    ],
  },
  services: {
    table: "services", title: "Services", singular: "service", labelKey: "name", adminOnly: true,
    description: "What customers can book, and how long each visit takes.", canCreate: true, canDelete: true, orderBy: "sort_order", ascending: true,
    fields: [
      { key: "name", label: "Name", type: "text", required: true, list: true },
      { key: "slug", label: "Web address name", type: "slug" },
      { key: "description", label: "Description", type: "textarea" },
      { key: "duration_minutes", label: "Length (minutes)", type: "number", required: true, fallback: 30, list: true },
      { key: "price_kes", label: "Price (KES)", type: "number", list: true, help: "Leave empty to show no price." },
      { key: "sort_order", label: "Order", type: "number", fallback: 0 },
      { key: "is_active", label: "Bookable", type: "boolean", fallback: true, list: true },
    ],
  },
  branches: {
    table: "branches", title: "Branches", singular: "branch", labelKey: "name", adminOnly: true,
    description: "Addresses, contacts and opening hours. Opening hours decide which appointment times customers can pick.",
    canCreate: true, canDelete: true, orderBy: "sort_order", ascending: true,
    fields: [
      { key: "name", label: "Name", type: "text", required: true, list: true },
      { key: "slug", label: "Web address name", type: "slug" },
      { key: "town", label: "Town", type: "text", required: true, list: true },
      { key: "address", label: "Address", type: "textarea", list: true },
      { key: "phone", label: "Phone", type: "text", list: true },
      { key: "whatsapp", label: "WhatsApp number", type: "text", help: "With country code, for example 254796409585." },
      { key: "email", label: "Email", type: "text" },
      { key: "map_url", label: "Google Maps link", type: "text" },
      { key: "hours", label: "Opening hours", type: "hours" },
      { key: "hours_confirmed", label: "Show these opening hours on the website", type: "boolean", fallback: false, list: true },
      { key: "sort_order", label: "Order", type: "number", fallback: 0 },
      { key: "is_active", label: "Visible", type: "boolean", fallback: true },
    ],
  },
  staff: {
    table: "staff_members", title: "Staff schedules", singular: "staff member", labelKey: "name", adminOnly: true,
    description: "Who sees customers at each branch and on which days. Each person on duty adds one appointment per time slot.",
    canCreate: true, canDelete: true, orderBy: "name", ascending: true,
    fields: [
      { key: "name", label: "Name", type: "text", required: true, list: true },
      { key: "title", label: "Role", type: "text", list: true },
      { key: "branch_id", label: "Branch", type: "ref", ref: "branches", required: true, list: true },
      { key: "working_days", label: "Working days", type: "days", fallback: ["mon", "tue", "wed", "thu", "fri", "sat"], list: true },
      { key: "is_active", label: "Active", type: "boolean", fallback: true, list: true },
    ],
  },
  closures: {
    table: "branch_closures", title: "Closed days", singular: "closed day", labelKey: "closed_on", adminOnly: true,
    description: "Public holidays and other days a branch takes no appointments.", canCreate: true, canDelete: true, orderBy: "closed_on",
    fields: [
      { key: "branch_id", label: "Branch", type: "ref", ref: "branches", required: true, list: true },
      { key: "closed_on", label: "Date", type: "date", required: true, list: true },
      { key: "reason", label: "Reason", type: "text", list: true },
    ],
  },
  promotions: {
    table: "promotions", title: "Promotions", singular: "promo code", labelKey: "code", adminOnly: true,
    description: "Discount codes customers enter at checkout.", canCreate: true, canDelete: true, orderBy: "created_at",
    fields: [
      { key: "code", label: "Code", type: "text", required: true, list: true, help: "Capital letters and numbers, for example DEW10." },
      { key: "description", label: "Shown to the customer", type: "text" },
      { key: "discount_type", label: "Type", type: "select", options: ["percent", "fixed"], required: true, fallback: "percent", list: true },
      { key: "value", label: "Value (% or KES)", type: "number", required: true, list: true },
      { key: "min_spend", label: "Minimum spend (KES)", type: "number", fallback: 0 },
      { key: "max_uses", label: "Maximum uses", type: "number", help: "Leave empty for no limit." },
      { key: "used_count", label: "Times used", type: "number", readOnly: true, list: true },
      { key: "starts_at", label: "Starts", type: "datetime" },
      { key: "ends_at", label: "Ends", type: "datetime", list: true },
      { key: "is_active", label: "Active", type: "boolean", fallback: true, list: true },
    ],
  },
  reviews: {
    table: "reviews", title: "Reviews", singular: "review", labelKey: "author_name", adminOnly: false,
    description: "Reviews written by signed-in customers. Only approved reviews appear on the website.", canCreate: false, canDelete: true, orderBy: "created_at",
    fields: [
      { key: "product_id", label: "Product", type: "ref", ref: "products", readOnly: true, list: true },
      { key: "author_name", label: "Customer", type: "text", readOnly: true, list: true },
      { key: "rating", label: "Rating", type: "number", readOnly: true, list: true },
      { key: "body", label: "Review", type: "textarea", readOnly: true, list: true },
      { key: "status", label: "Status", type: "select", options: ["pending", "approved", "rejected"], required: true, list: true },
    ],
  },
  blog: {
    table: "blog_posts", title: "Blog", singular: "article", labelKey: "title", adminOnly: true,
    description: "Educational articles. Start a line with ## for a heading and - for a bullet point.", canCreate: true, canDelete: true, orderBy: "published_at",
    fields: [
      { key: "title", label: "Title", type: "text", required: true, list: true },
      { key: "slug", label: "Web address name", type: "slug" },
      { key: "excerpt", label: "Short summary", type: "textarea" },
      { key: "body", label: "Article", type: "textarea", required: true },
      { key: "cover_image", label: "Cover photo", type: "image" },
      { key: "author", label: "Author", type: "text", list: true },
      { key: "published_at", label: "Publish date", type: "datetime", list: true },
      { key: "is_active", label: "Published", type: "boolean", fallback: true, list: true },
    ],
  },
  messages: {
    table: "contact_submissions", title: "Messages", singular: "message", labelKey: "name", adminOnly: false,
    description: "Messages sent through the contact form, newest first.", canCreate: false, canDelete: true, orderBy: "created_at",
    fields: [
      { key: "created_at", label: "Received", type: "datetime", readOnly: true, list: true },
      { key: "name", label: "Name", type: "text", readOnly: true, list: true },
      { key: "phone", label: "Phone", type: "text", readOnly: true, list: true },
      { key: "email", label: "Email", type: "text", readOnly: true, list: true },
      { key: "subject", label: "Subject", type: "text", readOnly: true },
      { key: "message", label: "Message", type: "textarea", readOnly: true, list: true },
      { key: "is_handled", label: "Handled", type: "boolean", list: true },
    ],
  },
  prescriptions: {
    table: "prescription_requests", title: "Prescription quotes", singular: "request", labelKey: "reference", adminOnly: false,
    description: "Uploaded prescriptions waiting for a quotation. Open the file, then record your quote and reply.", canCreate: false, canDelete: false, orderBy: "created_at",
    fields: [
      { key: "reference", label: "Reference", type: "text", readOnly: true, list: true },
      { key: "created_at", label: "Received", type: "datetime", readOnly: true, list: true },
      { key: "name", label: "Name", type: "text", readOnly: true, list: true },
      { key: "phone", label: "Phone", type: "text", readOnly: true, list: true },
      { key: "email", label: "Email", type: "text", readOnly: true },
      { key: "lens_interest", label: "Interested in", type: "text", readOnly: true },
      { key: "notes", label: "Customer notes", type: "textarea", readOnly: true },
      { key: "status", label: "Status", type: "select", options: ["new", "quoted", "closed"], required: true, list: true },
      { key: "quote_amount", label: "Quote (KES)", type: "number", list: true },
      { key: "staff_reply", label: "Reply shown to the customer", type: "textarea" },
    ],
  },
  customers: {
    table: "profiles", title: "Customers", singular: "customer", labelKey: "display_name", idKey: "user_id", adminOnly: false,
    description: "People who have signed in to the website.", canCreate: false, canDelete: false, orderBy: "created_at",
    fields: [
      { key: "display_name", label: "Name", type: "text", readOnly: true, list: true },
      { key: "email", label: "Email", type: "text", readOnly: true, list: true },
      { key: "phone", label: "Phone", type: "text", readOnly: true, list: true },
      { key: "created_at", label: "Joined", type: "datetime", readOnly: true, list: true },
    ],
  },
  orders: {
    table: "orders", title: "Orders", singular: "order", labelKey: "order_number", adminOnly: false,
    description: "Orders and in-store reservations.", canCreate: false, canDelete: false, orderBy: "created_at",
    fields: [{ key: "order_number", label: "Order", type: "text", readOnly: true, list: true }],
  },
  payments: {
    table: "payments", title: "Payments", singular: "payment", labelKey: "mpesa_receipt", adminOnly: false,
    description: "M-Pesa payment attempts and their results. Pay-on-pickup and pay-on-delivery orders are marked paid from the order itself.",
    canCreate: false, canDelete: false, orderBy: "created_at",
    fields: [
      { key: "created_at", label: "When", type: "datetime", readOnly: true, list: true },
      { key: "order_id", label: "Order", type: "ref", ref: "orders", readOnly: true, list: true },
      { key: "method", label: "Method", type: "text", readOnly: true, list: true },
      { key: "amount", label: "Amount", type: "number", readOnly: true, list: true },
      { key: "status", label: "Status", type: "text", readOnly: true, list: true },
      { key: "mpesa_receipt", label: "M-Pesa receipt", type: "text", readOnly: true, list: true },
      { key: "phone", label: "Phone", type: "text", readOnly: true, list: true },
      { key: "result_desc", label: "Result", type: "text", readOnly: true },
    ],
  },
  invitations: {
    table: "invitations", title: "Invitations", singular: "invitation", labelKey: "email", adminOnly: true,
    description: "The role is granted the first time this person signs in with the invited email.", canCreate: true, canDelete: true, orderBy: "created_at",
    fields: [
      { key: "email", label: "Email", type: "text", required: true, list: true },
      { key: "role", label: "Role", type: "select", options: ["staff", "admin"], required: true, fallback: "staff", list: true },
      { key: "used_at", label: "Accepted", type: "datetime", readOnly: true, list: true },
    ],
  },
  audit: {
    table: "audit_logs", title: "Audit log", singular: "entry", labelKey: "summary", adminOnly: true,
    description: "Every change made by staff and admins.", canCreate: false, canDelete: false, orderBy: "created_at",
    fields: [
      { key: "created_at", label: "When", type: "datetime", readOnly: true, list: true },
      { key: "actor_id", label: "By", type: "ref", ref: "customers", readOnly: true, list: true },
      { key: "action", label: "Action", type: "text", readOnly: true, list: true },
      { key: "table_name", label: "Area", type: "text", readOnly: true, list: true },
      { key: "summary", label: "Item", type: "text", readOnly: true, list: true },
    ],
  },
} satisfies Record<string, Resource>;

export type ResourceKey = keyof typeof RESOURCES;
export function isResourceKey(value: string): value is ResourceKey {
  return Object.hasOwn(RESOURCES, value);
}
export function getResource(key: ResourceKey): Resource {
  return RESOURCES[key];
}
export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
