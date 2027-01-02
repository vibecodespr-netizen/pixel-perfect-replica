/**
 * Owner-verified business contacts. These are the only public contact channels
 * DEW OPTICALS uses until the owner changes them in Admin → Settings.
 * The social URLs keep the exact profile/tracking parameters the owner provided.
 */
export const VERIFIED_CONTACT = {
  phone: "254796409585",
  phoneDisplay: "+254 796 409 585",
  whatsappNumber: "254796409585",
  whatsapp: "https://wa.me/254796409585",
  email: "dewopticals@gmail.com",
  facebook: "https://www.facebook.com/profile.php?id=61598309064204",
  youtube: "https://youtube.com/@dewopticals?si=h9e6_0o4g4nybuvo",
  tiktok: "https://www.tiktok.com/@dewopticals?is_from_webapp=1&sender_device=pc",
} as const;

type SocialNetwork = "facebook" | "youtube" | "tiktok" | "instagram";

/**
 * Restores the canonical, owner-supplied URL (with required query parameters)
 * for the known DEW OPTICALS profiles even when a stored row dropped its query
 * string. Any other profile URL (a future owner change) is returned untouched.
 */
export function canonicalSocialUrl(network: SocialNetwork, value: string | null | undefined): string | null {
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (!trimmed) {
    if (network === "facebook") return VERIFIED_CONTACT.facebook;
    if (network === "youtube") return VERIFIED_CONTACT.youtube;
    if (network === "tiktok") return VERIFIED_CONTACT.tiktok;
    return null;
  }
  const lower = trimmed.toLowerCase();
  if (network === "facebook" && lower.includes("facebook.com") && lower.includes("61598309064204")) {
    return VERIFIED_CONTACT.facebook;
  }
  if (network === "youtube" && /(?:youtube\.com|youtu\.be)\/(?:@)?dewopticals/i.test(trimmed)) {
    return VERIFIED_CONTACT.youtube;
  }
  if (network === "tiktok" && /tiktok\.com\/@dewopticals/i.test(trimmed)) {
    return VERIFIED_CONTACT.tiktok;
  }
  return trimmed;
}
