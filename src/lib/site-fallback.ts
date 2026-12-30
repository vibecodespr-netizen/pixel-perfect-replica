import type { SiteData } from "./types";

/** Real, owner-verified contact details only. Never invents branches, opening
 * hours, delivery fees, products, prices or reviews. */
export function fallbackSiteData(): SiteData {
  return {
    settings: {
      phone: "254796409585",
      whatsapp: "https://wa.me/254796409585",
      email: "dewopticals@gmail.com",
      announcement: null,
      delivery_fee_nairobi: null,
      delivery_fee_thika: null,
      delivery_fee_other: null,
      free_delivery_threshold: null,
      appointment_cutoff_hours: 2,
      facebook_url: "https://www.facebook.com/profile.php?id=61598309064204",
      instagram_url: null,
      tiktok_url: "https://www.tiktok.com/@dewopticals?is_from_webapp=1&sender_device=pc",
      youtube_url: "https://youtube.com/@dewopticals?si=h9e6_0o4g4nybuvo",
    },
    branches: [],
    categories: [],
    services: [],
    siteUnavailable: true,
  };
}

/** Public pages must still render when the catalogue database is temporarily
 * unavailable. Order/checkout paths keep calling loadSiteData() directly so
 * they fail closed instead of guessing delivery fees. */
export async function safeSiteData(load: () => Promise<SiteData>): Promise<SiteData> {
  try {
    return await load();
  } catch (error) {
    // Log the error type only: never serialize env values or driver config.
    console.error("Site data unavailable; serving contact-only fallback", error instanceof Error ? error.name : "unknown error");
    return fallbackSiteData();
  }
}

/** Lets public route loaders render an empty state instead of a fatal SSR error
 * when catalogue reads fail. Never fabricates products, prices or reviews. */
export async function safePublicQuery<T>(load: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await load();
  } catch (error) {
    console.error("Public data unavailable", error instanceof Error ? error.name : "unknown error");
    return fallback;
  }
}
