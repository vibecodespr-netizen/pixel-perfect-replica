import { db } from "./db.server";
import type { BlogPost, CartLine, Product, Review, SiteData, Variant } from "./types";

const PRODUCT_SELECT =
  "id, slug, name, brand, category_id, collection_id, description, price_kes, compare_at_price_kes, gender, frame_shape, frame_material, rim_type, face_shapes, lens_width_mm, bridge_width_mm, temple_length_mm, images, is_featured, is_sample, created_at, category:categories(slug, name), variants:product_variants(id, product_id, color_name, color_hex, stock, is_active)";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toProduct(row: any): Product {
  const variants: Variant[] = ((row.variants ?? []) as (Variant & { is_active: boolean })[])
    .filter((v) => v.is_active)
    .map(({ id, product_id, color_name, color_hex, stock }) => ({ id, product_id, color_name, color_hex, stock }));
  return { ...row, category: row.category ?? null, variants } as Product;
}

export async function loadSiteData(): Promise<SiteData> {
  try {
    const [settings, branches, categories, services] = await Promise.all([
      db().from("site_settings").select("*").eq("id", 1).maybeSingle(),
      db().from("branches").select("id, slug, name, town, address, phone, whatsapp, email, map_url, hours, hours_confirmed").eq("is_active", true).order("sort_order"),
      db().from("categories").select("id, slug, name, description").eq("is_active", true).order("sort_order"),
      db().from("services").select("id, slug, name, description, duration_minutes, price_kes").eq("is_active", true).order("sort_order"),
    ]);
    const s = settings.data ?? {};
    return {
      settings: {
        phone: s.phone ?? "254796409585", whatsapp: s.whatsapp ?? "https://wa.me/254796409585", email: s.email ?? "dewopticals@gmail.com", announcement: s.announcement ?? null,
        delivery_fee_nairobi: s.delivery_fee_nairobi ?? null, delivery_fee_thika: s.delivery_fee_thika ?? null,
        delivery_fee_other: s.delivery_fee_other ?? null, free_delivery_threshold: s.free_delivery_threshold ?? null,
        appointment_cutoff_hours: s.appointment_cutoff_hours ?? 2, facebook_url: s.facebook_url ?? null,
        instagram_url: s.instagram_url ?? null, tiktok_url: s.tiktok_url ?? null, youtube_url: s.youtube_url ?? null,
      },
      branches: branches.error ? [] : (branches.data ?? []),
      categories: categories.error ? [] : (categories.data ?? []),
      services: services.error ? [] : (services.data ?? []),
    };
  } catch (error) {
    console.error("loadSiteData failed, returning safe fallback", error);
    return {
      settings: {
        phone: "254796409585", whatsapp: "https://wa.me/254796409585", email: "dewopticals@gmail.com", announcement: null,
        delivery_fee_nairobi: null, delivery_fee_thika: null, delivery_fee_other: null, free_delivery_threshold: null,
        appointment_cutoff_hours: 2, facebook_url: null, instagram_url: null, tiktok_url: null, youtube_url: null,
      },
      branches: [], categories: [], services: [], siteUnavailable: true,
    };
  }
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
  let query = db().from("products").select(select, { count: "exact" }).eq("is_active", true);
  if (f.category) {
    const { data: cat } = await db().from("categories").select("id").eq("slug", f.category).maybeSingle();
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
  const { data, error } = await db().from("products").select(PRODUCT_SELECT).eq("slug", slug).eq("is_active", true).maybeSingle();
  if (error) throw new Error("Could not load the product");
  if (!data) return null;
  const product = toProduct(data);
  const [reviews, related] = await Promise.all([
    db().from("reviews").select("id, author_name, rating, body, created_at").eq("product_id", product.id).eq("status", "approved").order("created_at", { ascending: false }).limit(50),
    product.category_id
      ? db().from("products").select(PRODUCT_SELECT).eq("is_active", true).eq("category_id", product.category_id).neq("id", product.id).limit(4)
      : Promise.resolve({ data: [] }),
  ]);
  return { product, reviews: reviews.data ?? [], related: (related.data ?? []).map(toProduct) };
}

export async function loadProductsByIds(ids: string[]): Promise<Product[]> {
  if (ids.length === 0) return [];
  const { data } = await db().from("products").select(PRODUCT_SELECT).in("id", ids).eq("is_active", true);
  return (data ?? []).map(toProduct);
}

export async function loadCartLines(variantIds: string[]): Promise<CartLine[]> {
  if (variantIds.length === 0) return [];
  const { data, error } = await db()
    .from("product_variants")
    .select("id, color_name, stock, is_active, product:products(id, slug, name, price_kes, images, is_active, is_sample)")
    .in("id", variantIds);
  if (error) throw new Error("Could not load the cart");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ((data ?? []) as any[])
    .filter((v) => v.is_active && v.product?.is_active)
    .map((v) => ({
      variant_id: v.id, product_id: v.product.id, slug: v.product.slug, name: v.product.name, variant_name: v.color_name,
      image: v.product.images?.[0] ?? null, unit_price: v.product.price_kes, stock: v.stock, is_sample: v.product.is_sample,
    }));
}

export async function loadBlogPosts(): Promise<BlogPost[]> {
  const { data, error } = await db().from("blog_posts")
    .select("id, slug, title, excerpt, body, cover_image, author, published_at")
    .eq("is_active", true).lte("published_at", new Date().toISOString()).order("published_at", { ascending: false }).limit(100);
  if (error) throw new Error("Could not load articles");
  return data ?? [];
}
export async function loadBlogPost(slug: string): Promise<BlogPost | null> {
  const { data } = await db().from("blog_posts").select("id, slug, title, excerpt, body, cover_image, author, published_at")
    .eq("slug", slug).eq("is_active", true).lte("published_at", new Date().toISOString()).maybeSingle();
  return data ?? null;
}
