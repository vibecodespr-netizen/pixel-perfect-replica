import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => vi.fn());

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    const builder = {
      handler: (fn: unknown) => fn,
      inputValidator: () => builder,
    };
    return builder;
  },
}));
vi.mock("@/lib/db.server", () => ({ db, publicDb: db }));

import { getSiteData } from "@/lib/public.functions";
import type { SiteData } from "@/lib/types";

const loadSite = getSiteData as unknown as () => Promise<SiteData>;

describe("Root SSR site data with missing Supabase configuration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns contact-only fallback instead of throwing 'Could not load the site'", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    db.mockImplementation(() => {
      throw new Error("The Supabase secrets project_id and secret_key are not set.");
    });
    try {
      const site = await loadSite();
      expect(site.siteUnavailable).toBe(true);
      expect(site.settings.phone).toBe("254796409585");
      expect(site.settings.email).toBe("dewopticals@gmail.com");
      expect(site.settings.delivery_fee_nairobi).toBeNull();
      expect(site.branches).toEqual([]);
      expect(site.categories).toEqual([]);
      expect(site.services).toEqual([]);
      expect(spy).toHaveBeenCalled();
      expect(JSON.stringify(spy.mock.calls)).not.toContain("project_id and secret_key");
    } finally {
      spy.mockRestore();
    }
  });

  it("returns live data when Supabase is configured and healthy", async () => {
    const order = (rows: unknown[]) => ({ select: () => ({ eq: () => ({ order: () => Promise.resolve({ data: rows, error: null }), maybeSingle: () => Promise.resolve({ data: rows[0] ?? null, error: null }) }), maybeSingle: () => Promise.resolve({ data: rows[0] ?? null, error: null }) }) });
    db.mockReturnValue({
      from: (table: string) => {
        if (table === "site_settings") return order([{ phone: "254796409585", announcement: "Hello" }]);
        return order([]);
      },
    });
    const site = await loadSite();
    expect(site.siteUnavailable).toBeUndefined();
    expect(site.settings.announcement).toBe("Hello");
  });
});
