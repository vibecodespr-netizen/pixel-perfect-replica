export type DayKey = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";
export type BranchHours = Partial<Record<DayKey, [string, string] | null>>;

export interface SiteSettings {
  phone: string | null; whatsapp: string | null; email: string | null; announcement: string | null;
  delivery_fee_nairobi: number | null; delivery_fee_thika: number | null; delivery_fee_other: number | null;
  free_delivery_threshold: number | null; appointment_cutoff_hours: number;
  facebook_url: string | null; instagram_url: string | null; tiktok_url: string | null; youtube_url: string | null;
}
export interface Branch {
  id: string; slug: string; name: string; town: string; address: string | null; phone: string | null;
  whatsapp: string | null; email: string | null; map_url: string | null; hours: BranchHours; hours_confirmed: boolean;
}
export interface Category { id: string; slug: string; name: string; description: string | null }
export interface Service { id: string; slug: string; name: string; description: string | null; duration_minutes: number; price_kes: number | null }
export interface Variant { id: string; product_id: string; color_name: string; color_hex: string; stock: number }
export interface Product {
  id: string; slug: string; name: string; brand: string | null; category_id: string | null; collection_id: string | null;
  description: string | null; price_kes: number | null; compare_at_price_kes: number | null; gender: string;
  frame_shape: string | null; frame_material: string | null; rim_type: string | null; face_shapes: string[];
  lens_width_mm: number | null; bridge_width_mm: number | null; temple_length_mm: number | null;
  images: string[]; is_featured: boolean; is_sample: boolean; created_at: string;
  category: { slug: string; name: string } | null;
  variants: Variant[];
}
export interface Review { id: string; author_name: string; rating: number; body: string; created_at: string }
export interface BlogPost { id: string; slug: string; title: string; excerpt: string | null; body: string; cover_image: string | null; author: string | null; published_at: string }
export interface SiteData { settings: SiteSettings; branches: Branch[]; categories: Category[]; services: Service[]; siteUnavailable?: boolean }

export interface CartLine {
  variant_id: string; product_id: string; slug: string; name: string; variant_name: string; image: string | null;
  unit_price: number | null; stock: number; is_sample: boolean;
}
export interface OrderView {
  order_number: string; created_at: string; status: string; payment_status: string; payment_method: string;
  fulfilment: string; customer_name: string; phone: string; delivery_area: string | null; delivery_address: string | null;
  branch_name: string | null; subtotal: number; discount: number; delivery_fee: number | null; total: number;
  items: { name: string; variant_name: string | null; image: string | null; unit_price: number; quantity: number }[];
  events: { status: string; note: string | null; created_at: string }[];
}
export interface AppointmentView {
  reference: string; starts_at: string; ends_at: string; status: string; customer_name: string;
  branch_id: string; branch_name: string; service_id: string; service_name: string; can_modify: boolean;
}
