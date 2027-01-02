import { describe, expect, it, vi } from "vitest";
import { Route as AdminRoute } from "@/routes/admin";
import { readTokenFromCookie, requestAccessToken } from "@/lib/token-cookie";
import { fallbackSiteData, safePublicQuery, safeSiteData } from "@/lib/site-fallback";

describe("Independent session token reading", () => {
  it("reads the app's own cookie and Supabase cookies", () => {
    expect(readTokenFromCookie("sb-dew-auth-token=raw-jwt; other=1")).toBe("raw-jwt");
    expect(readTokenFromCookie("sb-uahrjoafmwnrrjhrbfkt-auth-token=raw-jwt")).toBe("raw-jwt");
  });

  it("handles base64 JSON and chunked cookies", () => {
    const encoded = `base64-${btoa(JSON.stringify(["chunked-token"]))}`;
    expect(readTokenFromCookie(`sb-dew-auth-token.0=${encoded.slice(0, 12)}; sb-dew-auth-token.1=${encoded.slice(12)}`)).toBe("chunked-token");
    expect(readTokenFromCookie(`sb-dew-auth-token=${encodeURIComponent(JSON.stringify({ access_token: "json-token" }))}`)).toBe("json-token");
  });

  it("prefers the Bearer header and ignores malformed cookies", () => {
    expect(requestAccessToken(new Request("https://dewopticals.vercel.app/", {
      headers: { authorization: "Bearer header-token", cookie: "sb-dew-auth-token=cookie-token" },
    }))).toBe("header-token");
    expect(requestAccessToken(new Request("https://dewopticals.vercel.app/", {
      headers: { cookie: "sb-dew-auth-token=null" },
    }))).toBeNull();
    expect(requestAccessToken(null)).toBeNull();
  });
});

describe("Public SSR resilience", () => {
  it("uses only verified contacts and invents no inventory, branches or fees", () => {
    const site = fallbackSiteData();
    expect(site.siteUnavailable).toBe(true);
    expect(site.settings.phone).toBe("254796409585");
    expect(site.settings.whatsapp).toBe("https://wa.me/254796409585");
    expect(site.settings.email).toBe("dewopticals@gmail.com");
    expect(site.settings.facebook_url).toBe("https://www.facebook.com/profile.php?id=61598309064204");
    expect(site.settings.youtube_url).toBe("https://youtube.com/@dewopticals?si=h9e6_0o4g4nybuvo");
    expect(site.settings.tiktok_url).toContain("tiktok.com/@dewopticals");
    expect(site.settings.instagram_url).toBeNull();
    expect(site.settings.delivery_fee_nairobi).toBeNull();
    expect(site.settings.delivery_fee_thika).toBeNull();
    expect(site.settings.delivery_fee_other).toBeNull();
    expect(site.branches).toEqual([]);
    expect(site.categories).toEqual([]);
    expect(site.services).toEqual([]);
  });

  it("falls back without throwing or logging secret details when site data fails", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      const site = await safeSiteData(async () => {
        throw new Error("The Supabase secrets SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are not set.");
      });
      expect(site.siteUnavailable).toBe(true);
      expect(site.settings.phone).toBe("254796409585");
      expect(spy.mock.calls[0]?.[0]).toBe("Site data unavailable; serving contact-only fallback");
      expect(JSON.stringify(spy.mock.calls)).not.toContain("SUPABASE_SERVICE_ROLE_KEY");

      expect(await safePublicQuery(async () => {
        throw new Error("connect failed");
      }, { products: [], total: 0, page: 1, pageSize: 4 })).toEqual({ products: [], total: 0, page: 1, pageSize: 4 });

      const fresh = fallbackSiteData();
      fresh.settings.announcement = "Open today";
      expect(await safeSiteData(async () => fresh)).toEqual(fresh);
    } finally {
      spy.mockRestore();
    }
  });
});

describe("Protected route authorization", () => {
  it("redirects guests away from /admin", () => {
    const beforeLoad = AdminRoute.options.beforeLoad;
    expect(typeof beforeLoad).toBe("function");
    expect(() => (beforeLoad as (opts: unknown) => void)({ context: { session: null } })).toThrow();
    try {
      (beforeLoad as (opts: unknown) => void)({ context: { session: null } });
    } catch (err) {
      expect(err).toBeInstanceOf(Response);
      expect((err as Response).status).toBe(307);
      expect((err as unknown as { options: unknown }).options).toMatchObject({
        to: "/sign-in",
        search: { next: "/admin" },
      });
    }
  });

  it("allows a signed-in session through the admin guard (staff check happens in the layout)", () => {
    const beforeLoad = AdminRoute.options.beforeLoad;
    expect(() =>
      (beforeLoad as (opts: unknown) => void)({
        context: { session: { user: { id: "209986dc-a7f5-4e1b-9996-41b3a69dc6f5" }, session: {} } },
      }),
    ).not.toThrow();
  });
});
