/**
 * The eight sample products and three sample articles ship with photography
 * sourced from Unsplash (the original asset URLs). Early data imports stored
 * retired preview-proxy asset paths that no longer exist in an independent
 * deployment. This map resolves those legacy paths — and the bare sample
 * filenames — back to the source photo so existing database rows keep working
 * without a manual data migration.
 *
 * Owner-uploaded media (/api/public/media/...) and ordinary https URLs are
 * never touched.
 */
const U = (id: string, w = 1200) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

const SAMPLE_IMAGE_BY_FILE: Record<string, string> = {
  "aviator-gold.webp": U("photo-1570295999919-56ceb5ecca61"),
  "cateye-burgundy.webp": U("photo-1508296695146-257a814070b4"),
  "geo-rosegold.webp": U("photo-1511499767150-a48a237f0083"),
  "oval-silver.webp": U("photo-1574258495973-f010dfbb5371"),
  "rect-black.webp": U("photo-1509631179647-0177331693ae"),
  "round-tortoise.webp": U("photo-1529139574466-a303027c1d8b"),
  "square-clear.webp": U("photo-1556905055-8f358a7a47b2"),
  "wayfarer-navy.webp": U("photo-1577803645773-f96470509666"),
  "hero.webp": U("photo-1572635196237-14b3f281503f"),
  "boutique.webp": U("photo-1516762689617-e16ffcef465d"),
  "exam.webp": U("photo-1582104495764-28b9c6497f64"),
  "lenses.webp": U("photo-1591076482161-42ce6da69f67"),
  "dew-mark.png": U("photo-1577803645773-f96470509666", 200),
};

export function sampleImageFor(value: string | null | undefined): string | null {
  if (!value || typeof value !== "string") return null;
  const path = value.split("?")[0] ?? value;
  const file = path.slice(path.lastIndexOf("/") + 1).toLowerCase();
  if (file && SAMPLE_IMAGE_BY_FILE[file]) return SAMPLE_IMAGE_BY_FILE[file];
  // Some stored values may be the proxy prefix without a recognisable filename tail.
  if (value.includes("/__l5e/")) return null;
  return null;
}
