import { beforeEach, describe, expect, it, vi } from "vitest";

const getClientSession = vi.hoisted(() => vi.fn());
const getRequest = vi.hoisted(() => vi.fn());
const setResponseHeader = vi.hoisted(() => vi.fn());

vi.mock("@tanstack/react-start/server", () => ({ getRequest, setResponseHeader }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({ handler: (fn: unknown) => fn }),
  createMiddleware: () => ({ server: (fn: unknown) => fn }),
}));
vi.mock("@/integrations/lovable.server", () => ({ lovable: { auth: { getClientSession } } }));

import { loadSession } from "@/integrations/auth/session";
import { requireUserId } from "@/lib/db.server";
import { requireUser } from "@/lib/auth-middleware";

describe("Session loading and protected server functions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getRequest.mockReturnValue(new Request("https://dewopticals.vercel.app/"));
  });

  it("returns null (signed out) and logs clearly when auth configuration fails", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    getClientSession.mockRejectedValue(new Error("Auth server configuration error: missing LOVABLE_AUTH_SECRET, LOVABLE_AUTH_CLIENT_ID"));
    try {
      expect(await loadSession()).toBeNull();
      expect(setResponseHeader).toHaveBeenCalledWith("Cache-Control", "private, no-store");
      expect(spy).toHaveBeenCalled();
      expect(String(spy.mock.calls[0]?.[0])).toContain("LOVABLE_AUTH_*");
      expect(JSON.stringify(spy.mock.calls)).not.toContain("missing LOVABLE_AUTH_SECRET");
    } finally {
      spy.mockRestore();
    }
  });

  it("returns the client session without a token when auth is configured", async () => {
    getClientSession.mockResolvedValue({
      user: { id: "209986dc-a7f5-4e1b-9996-41b3a69dc6f5", email: "dewopticals@gmail.com" },
      session: { id: "sess-1" },
    });
    const session = await loadSession();
    expect(session?.user.id).toBe("209986dc-a7f5-4e1b-9996-41b3a69dc6f5");
    expect(JSON.stringify(session)).not.toContain("token");
  });

  it("fails closed for unauthenticated server function calls", async () => {
    getClientSession.mockRejectedValue(new Error("Auth server configuration error"));
    await expect(requireUserId()).rejects.toThrow("Unauthorized");
    await expect(
      (requireUser as unknown as (opts: { next: (args: { context: Record<string, unknown> }) => unknown }) => Promise<unknown>)({
        next: ({ context }) => context,
      }),
    ).rejects.toThrow("Unauthorized");
  });

  it("passes the verified user id to authenticated server functions", async () => {
    getClientSession.mockResolvedValue({ user: { id: "209986dc-a7f5-4e1b-9996-41b3a69dc6f5" }, session: {} });
    expect(await requireUserId()).toBe("209986dc-a7f5-4e1b-9996-41b3a69dc6f5");
    await expect(
      (requireUser as unknown as (opts: { next: (args: { context: Record<string, unknown> }) => unknown }) => Promise<unknown>)({
        next: ({ context }) => context,
      }),
    ).resolves.toEqual({ userId: "209986dc-a7f5-4e1b-9996-41b3a69dc6f5" });
  });
});
