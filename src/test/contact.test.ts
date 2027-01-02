import { describe, expect, it } from "vitest";
import { canonicalSocialUrl, VERIFIED_CONTACT } from "@/lib/contact";

describe("verified contact channels", () => {
  it("uses the exact owner-supplied social URLs", () => {
    expect(VERIFIED_CONTACT.phone).toBe("254796409585");
    expect(VERIFIED_CONTACT.whatsapp).toBe("https://wa.me/254796409585");
    expect(VERIFIED_CONTACT.email).toBe("dewopticals@gmail.com");
    expect(VERIFIED_CONTACT.facebook).toContain("61598309064204");
    expect(VERIFIED_CONTACT.youtube).toBe("https://youtube.com/@dewopticals?si=h9e6_0o4g4nybuvo");
    expect(VERIFIED_CONTACT.tiktok).toBe("https://www.tiktok.com/@dewopticals?is_from_webapp=1&sender_device=pc");
  });

  it("restores missing social links to the verified profiles", () => {
    expect(canonicalSocialUrl("facebook", null)).toBe(VERIFIED_CONTACT.facebook);
    expect(canonicalSocialUrl("youtube", "")).toBe(VERIFIED_CONTACT.youtube);
    expect(canonicalSocialUrl("tiktok", undefined)).toBe(VERIFIED_CONTACT.tiktok);
  });

  it("repairs stored URLs that lost their query parameters", () => {
    expect(canonicalSocialUrl("youtube", "https://youtube.com/@dewopticals")).toBe(VERIFIED_CONTACT.youtube);
    expect(canonicalSocialUrl("tiktok", "https://www.tiktok.com/@dewopticals")).toBe(VERIFIED_CONTACT.tiktok);
    expect(canonicalSocialUrl("facebook", "https://www.facebook.com/profile.php?id=61598309064204")).toBe(VERIFIED_CONTACT.facebook);
  });

  it("leaves unrelated owner-supplied URLs untouched", () => {
    const other = "https://youtube.com/@other-clinic";
    expect(canonicalSocialUrl("youtube", other)).toBe(other);
    const otherFb = "https://www.facebook.com/otherpage";
    expect(canonicalSocialUrl("facebook", otherFb)).toBe(otherFb);
  });
});
