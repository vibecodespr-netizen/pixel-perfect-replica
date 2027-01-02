import { publicDb } from "./db.server";
import { canonicalSocialUrl, VERIFIED_CONTACT } from "./contact";
import { normalizeImageUrl } from "./image-normalizer";
import { whatsappLink } from "./format";
import type { BlogPost, CartLine, Product, Review, SiteData, Variant } from "./types";

const PRODUCT_SELECT =
  "id, slug, name, brand, category_id, collection_id, description, price_kes, compare_at_price_kes, gender, frame_shape, frame_material, rim_type, face_shapes, lens_width_mm, bridge_width_mm, temple_length_mm, images, is_featured, is_sample, created_at, category:categories(slug, name), variants:product_variants(id, product_id, color_name, color_hex, stock, is_active)";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toProduct(row: any): Product {
  const variants: Variant[] = ((row.variants ?? []) as (Variant & { is_active: boolean })[])
    .filter((v) => v.is_active)
    .map(({ id, product_id, color_name, color_hex, stock }) => ({ id, product_id, color_name, color_hex, stock }));
  return {
    ...row,
    images: Array.isArray(row.images) ? (row.images as string[]).map((src) => normalizeImageUrl(src)) : [],
    category: row.category ?? null,
    variants,
  } as Product;
}

export async function loadSiteData(): Promise<SiteData> {
  // Each public collection degrades independently; a missing table or failed
  // query yields an empty list rather than taking every page down. An error
  // constructing the server client propagates to safeSiteData(), which serves
  // the fully verified contact-only fallback.
  const [settingsResult, branchesResult, categoriesResult, servicesResult] = await Promise.all([
    publicDb().from("site_settings").select("*").eq("id", 1).maybeSingle(),
    publicDb().from("branches").select("id, slug, name, town, address, phone, whatsapp, email, map_url, hours, hours_confirmed").eq("is_active", true).order("sort_order"),
    publicDb().from("categories").select("id, slug, name, description").eq("is_active", true).order("sort_order"),
    publicDb().from("services").select("id, slug, name, description, duration_minutes, price_kes").eq("is_active", true).order("sort_order"),
  ]);

  if (settingsResult.error) throw settingsResult.error;
  const s = (settingsResult.data ?? {}) as Record<string, unknown>;
  const str = (key: string): string | null => (typeof s[key] === "string" && s[key] ? (s[key] as string) : null);
  const num = (key: string): number | null => (typeof s[key] === "number" ? (s[key] as number) : null);
  const rawWhatsapp = str("whatsapp");

  return {
    settings: {
      phone: str("phone") ?? VERIFIED_CONTACT.phone,
      // Stored as digits or a full link; always expose a usable wa.me URL.
      whatsapp: rawWhatsapp ? (whatsappLink(rawWhatsapp) ?? VERIFIED_CONTACT.whatsapp) : VERIFIED_CONTACT.whatsapp,
      email: str("email") ?? VERIFIED_CONTACT.email,
      announcement: str("announcement"),
      delivery_fee_nairobi: num("delivery_fee_nairobi"),
      delivery_fee_thika: num("delivery_fee_thika"),
      delivery_fee_other: num("delivery_fee_other"),
      free_delivery_threshold: num("free_delivery_threshold"),
      appointment_cutoff_hours: num("appointment_cutoff_hours") ?? 2,
      facebook_url: canonicalSocialUrl("facebook", str("facebook_url")),
      instagram_url: str("instagram_url"),
      tiktok_url: canonicalSocialUrl("tiktok", str("tiktok_url")),
      youtube_url: canonicalSocialUrl("youtube", str("youtube_url")),
    },
    branches: branchesResult.error ? [] : (branchesResult.data ?? []),
    categories: categoriesResult.error ? [] : (categoriesResult.data ?? []),
    services: servicesResult.error ? [] : (servicesResult.data ?? []),
  };
}

export interface ProductFilters {
  category?: string | undefined; q?: string | undefined; shape?: string | undefined; gender?: string | undefined;
  material?: string | undefined; min?: number | undefined; max?: number | undefined; stock?: boolean | undefined;
  sort?: string | undefined; page?: number | undefined; featured?: boolean | undefined; pageSize?: number | undefined;
}
export interface ProductPage { products: Product[]; total: number; page: number; pageSize: number }

export async function loadProducts(f: ProductFilters): Promise<ProductPage> {
  const pageSize = Math.min(Math.max(f.pageSize ?? 12, 1), 200);
  const page = Math.max(f.page ?? 1, 1);
  const select = f.stock ? PRODUCT_SELECT.replace("variants:product_variants(", "variants:product_variants!inner(") : PRODUCT_SELECT;
  let query = publicDb().from("products").select(select, { count: "exact" }).eq("is_active", true);
  if (f.category) {
    const { data: cat } = await publicDb().from("categories").select("id").eq("slug", f.category).maybeSingle();
    if (!cat) return { products: [], total: 0, page, pageSize };
    query = query.eq("category_id", cat.id);
  }
  const q = f.q?.replace(/[,()%*\\]/g, " ").trim().slice(0, 60);
  if (q) query = query.or(`name.ilike.%${q}%,brand.ilike.%${q}%,description.ilike.%${q}%`);
  if (f.shape) query = query.eq("frame_shape", f.shape);
  if (f.gender) query = query.in("gender", [f.gender, "unisex"]);
  if (f.material) query = query.ilike("frame_material", `%${f.material.replace(/[%,()]/g, "")}%`);
  if (f.min !== undefined) query = query.gte("price_kes", f.min);
  if (f.max !== undefined) query = query.lte("price_kes", f.max);
  if (f.featured) query = query.eq("is_featured", true);
  if (f.stock) query = query.gt("product_variants.stock", 0).eq("product_variants.is_active", true);
  if (f.sort === "price-asc") query = query.order("price_kes", { ascending: true, nullsFirst: false });
  else if (f.sort === "price-desc") query = query.order("price_kes", { ascending: false, nullsFirst: false });
  else if (f.sort === "name") query = query.order("name");
  else query = query.order("is_featured", { ascending: false }).order("created_at", { ascending: false });
  const from = (page - 1) * pageSize;
  const { data, count, error } = await query.order("id").range(from, from + pageSize - 1);
  if (error) {
    console.error("Products failed", error);
    throw new Error("Could not load products");
  }
  return { products: (data ?? []).map(toProduct), total: count ?? 0, page, pageSize };
}

export async function loadProduct(slug: string): Promise<{ product: Product; reviews: Review[]; related: Product[] } | null> {
  const { data, error } = await publicDb().from("products").select(PRODUCT_SELECT).eq("slug", slug).eq("is_active", true).maybeSingle();
  if (error) throw new Error("Could not load the product");
  if (!data) return null;
  const product = toProduct(data);
  const [reviews, related] = await Promise.all([
    publicDb().from("reviews").select("id, author_name, rating, body, created_at").eq("product_id", product.id).eq("status", "approved").order("created_at", { ascending: false }).limit(50),
    product.category_id
      ? publicDb().from("products").select(PRODUCT_SELECT).eq("is_active", true).eq("category_id", product.category_id).neq("id", product.id).limit(4)
      : Promise.resolve({ data: [] }),
  ]);
  return { product, reviews: reviews.data ?? [], related: (related.data ?? []).map(toProduct) };
}

export async function loadProductsByIds(ids: string[]): Promise<Product[]> {
  if (ids.length === 0) return [];
  const { data } = await publicDb().from("products").select(PRODUCT_SELECT).in("id", ids).eq("is_active", true);
  return (data ?? []).map(toProduct);
}

export async function loadCartLines(variantIds: string[]): Promise<CartLine[]> {
  if (variantIds.length === 0) return [];
  const { data, error } = await publicDb()
    .from("product_variants")
    .select("id, color_name, stock, is_active, product:products(id, slug, name, price_kes, images, is_active, is_sample)")
    .in("id", variantIds);
  if (error) throw new Error("Could not load the cart");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ((data ?? []) as any[])
    .filter((v) => v.is_active && v.product?.is_active)
    .map((v) => ({
      variant_id: v.id, product_id: v.product.id, slug: v.product.slug, name: v.product.name, variant_name: v.color_name,
      image: normalizeImageUrl(v.product.images?.[0] ?? null), unit_price: v.product.price_kes, stock: v.stock, is_sample: v.product.is_sample,
    }));
}

export async function loadBlogPosts(): Promise<BlogPost[]> {
  const { data, error } = await publicDb().from("blog_posts")
    .select("id, slug, title, excerpt, body, cover_image, author, published_at")
    .eq("is_active", true).lte("published_at", new Date().toISOString()).order("published_at", { ascending: false }).limit(100);
  if (error) throw new Error("Could not load articles");
  return ((data ?? []) as BlogPost[]).map((post) => ({ ...post, cover_image: post.cover_image ? normalizeImageUrl(post.cover_image) : post.cover_image }));
}
export async function loadBlogPost(slug: string): Promise<BlogPost | null> {
  const { data } = await publicDb().from("blog_posts").select("id, slug, title, excerpt, body, cover_image, author, published_at")
    .eq("slug", slug).eq("is_active", true).lte("published_at", new Date().toISOString()).maybeSingle();
  return data ? { ...(data as BlogPost), cover_image: data.cover_image ? normalizeImageUrl(data.cover_image) : data.cover_image } : null;
}
