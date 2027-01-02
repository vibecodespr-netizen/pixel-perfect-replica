import type { SiteData } from "./types";
import { VERIFIED_CONTACT } from "./contact";

/** Real, owner-verified contact details only. Never invents branches, opening
 * hours, delivery fees, products, prices or reviews. */
export function fallbackSiteData(): SiteData {
  return {
    settings: {
      phone: VERIFIED_CONTACT.phone,
      whatsapp: VERIFIED_CONTACT.whatsapp,
      email: VERIFIED_CONTACT.email,
      announcement: null,
      delivery_fee_nairobi: null,
      delivery_fee_thika: null,
      delivery_fee_other: null,
      free_delivery_threshold: null,
      appointment_cutoff_hours: 2,
      facebook_url: VERIFIED_CONTACT.facebook,
      instagram_url: null,
      tiktok_url: VERIFIED_CONTACT.tiktok,
      youtube_url: VERIFIED_CONTACT.youtube,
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
