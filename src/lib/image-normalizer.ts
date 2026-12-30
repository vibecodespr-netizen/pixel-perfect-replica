export function normalizeImageUrl(url?: string | null): string {
  if (!url || typeof url !== "string" || url.trim() === "") {
    return "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=1200&q=80";
  }
  const trimmed = url.trim();
  if (trimmed.includes("/__l5e/assets-v1/") || trimmed.includes("/__l5e/") || trimmed.startsWith("blob:") || trimmed.includes("undefined") || trimmed.includes("null")) {
    if (trimmed.toLowerCase().includes("blog") || trimmed.toLowerCase().includes("post") || trimmed.toLowerCase().includes("exam") || trimmed.toLowerCase().includes("clinic")) {
      return "https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=1200&q=80";
    }
    return "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=1200&q=80";
  }
  if (trimmed.startsWith("/")) {
    return trimmed;
  }
  return trimmed;
}

export function handleImageError(e: React.SyntheticEvent<HTMLImageElement, Event>) {
  const target = e.currentTarget;
  const fallback = "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=1200&q=80";
  if (target.src !== fallback) {
    target.src = fallback;
  }
}
