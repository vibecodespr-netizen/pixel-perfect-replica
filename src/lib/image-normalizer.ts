import { sampleImageFor } from "./sample-images";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=1200&q=80";
const CLINIC_FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=1200&q=80";

/** Validates stored image URLs, repairs legacy sample proxy paths and substitutes
 * a neutral sample photo for broken or temporary values. Owner-uploaded https
 * and site-relative / paths pass through. */
export function normalizeImageUrl(url?: string | null): string {
  if (!url || typeof url !== "string") return FALLBACK_IMAGE;
  const trimmed = url.trim();

  const sample = sampleImageFor(trimmed);
  if (sample) return sample;

  const invalid =
    !trimmed ||
    trimmed.startsWith("blob:") ||
    trimmed.includes("/__l5e/") ||
    trimmed.includes("undefined") ||
    trimmed.includes("null") ||
    !(trimmed.startsWith("https://") || trimmed.startsWith("/"));

  if (invalid) {
    const lower = trimmed.toLowerCase();
    if (lower.includes("blog") || lower.includes("post") || lower.includes("exam") || lower.includes("clinic")) {
      return CLINIC_FALLBACK_IMAGE;
    }
    return FALLBACK_IMAGE;
  }
  return trimmed;
}

export function handleImageError(e: React.SyntheticEvent<HTMLImageElement, Event>) {
  const target = e.currentTarget;
  if (target.src !== FALLBACK_IMAGE) {
    target.src = FALLBACK_IMAGE;
  }
}
