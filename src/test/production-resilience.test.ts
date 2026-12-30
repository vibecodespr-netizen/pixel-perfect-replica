import { describe, expect, it, vi } from "vitest";
import { Route as AdminRoute } from "@/routes/admin";
import {
  authSubPath,
  isConfigurationErrorResponse,
  isSessionProbe,
  unauthenticatedProbeResponse,
} from "@/lib/auth-route-resilience";
import { fallbackSiteData, safePublicQuery, safeSiteData } from "@/lib/site-fallback";

describe("Auth route resilience", () => {
  it("extracts the auth sub-path", () => {
    expect(authSubPath("/api/auth/get-session")).toBe("get-session");
    expect(authSubPath("/api/auth/access-token")).toBe("access-token");
    expect(authSubPath("/api/auth/sign-in")).toBe("sign-in");
    expect(authSubPath("/api/auth")).toBe("");
    expect(authSubPath("/eyewear")).toBe("");
  });

  it("treats only read-only GET probes as degradable", () => {
    expect(isSessionProbe("GET", "get-session")).toBe(true);
    expect(isSessionProbe("GET", "access-token")).toBe(true);
    expect(isSessionProbe("POST", "access-token")).toBe(false);
    expect(isSessionProbe("POST", "sign-in")).toBe(false);
    expect(isSessionProbe("GET", "callback")).toBe(false);
  });

  it("recognises the SDK configuration error without exposing details", async () => {
    const configError = new Response(JSON.stringify({ code: "configuration", message: "Sign-in isn't set up on this site." }), {
      status: 500,
      headers: { "content-type": "application/json" },
    });
    expect(await isConfigurationErrorResponse(configError)).toBe(true);
    expect(await isConfigurationErrorResponse(new Response(JSON.stringify({ message: "Not Found" }), { status: 404 }))).toBe(false);
    expect(await isConfigurationErrorResponse(new Response("error", { status: 500 }))).toBe(false);
    expect(await isConfigurationErrorResponse(new Response(JSON.stringify({ code: "unauthenticated" }), { status: 401 }))).toBe(false);
  });

  it("returns an anonymous response with a clear unconfigured signal and no token", async () => {
    const res = unauthenticatedProbeResponse(true);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(res.headers.get("x-auth-status")).toBe("unconfigured");
    const body = await res.json();
    expect(body.data).toBeNull();
    expect(body.warning).toContain("not configured");
    expect(JSON.stringify(body)).not.toMatch(/access_token|secret|apikey|LOVABLE_AUTH_/i);

    const anonymous = unauthenticatedProbeResponse(false);
    expect(anonymous.headers.get("x-auth-status")).toBe("anonymous");
    expect(await anonymous.json()).toEqual({ data: null });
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

  it("falls back without throwing when site data or a public query fails", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      const site = await safeSiteData(async () => {
        throw new Error("The Supabase secrets project_id and secret_key are not set.");
      });
      expect(site.siteUnavailable).toBe(true);
      expect(site.settings.phone).toBe("254796409585");
      expect(spy.mock.calls[0]?.[0]).toBe("Site data unavailable; serving contact-only fallback");
      expect(JSON.stringify(spy.mock.calls)).not.toContain("project_id and secret_key");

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
