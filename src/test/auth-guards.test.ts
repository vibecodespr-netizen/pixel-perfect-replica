import { beforeEach, describe, expect, it, vi } from "vitest";

const getUser = vi.hoisted(() => vi.fn());
const getRequest = vi.hoisted(() => vi.fn());
const setResponseHeader = vi.hoisted(() => vi.fn());

vi.mock("@tanstack/react-start/server", () => ({ getRequest, setResponseHeader }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({ handler: (fn: unknown) => fn }),
  createMiddleware: () => ({ server: (fn: unknown) => fn }),
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    auth: { getUser },
  }),
}));

import { loadSession } from "@/integrations/auth/session";
import { requireUserId } from "@/lib/db.server";
import { requireUser } from "@/lib/auth-middleware";

describe("Session loading and protected server functions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env["SUPABASE_URL"] = "https://example.supabase.co";
    process.env["SUPABASE_PUBLISHABLE_KEY"] = "public-key";
    process.env["secret_key"] = "secret-key";
    getRequest.mockReturnValue(new Request("https://dewopticals.vercel.app/", {
      headers: { authorization: "Bearer mock-token" }
    }));
  });

  it("returns null (signed out) when supabase auth getUser fails or returns no user", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: new Error("invalid token") });
    const session = await loadSession();
    expect(session).toBeNull();
    expect(setResponseHeader).toHaveBeenCalledWith("Cache-Control", "private, no-store");
  });

  it("returns the client session when supabase auth succeeds", async () => {
    getUser.mockResolvedValue({
      data: {
        user: {
          id: "209986dc-a7f5-4e1b-9996-41b3a69dc6f5",
          email: "dewopticals@gmail.com",
          user_metadata: { full_name: "Dew Opticals" },
        },
      },
      error: null,
    });
    const session = await loadSession();
    expect(session?.user.id).toBe("209986dc-a7f5-4e1b-9996-41b3a69dc6f5");
    expect(session?.accessToken).toBe("mock-token");
  });

  it("fails closed for unauthenticated server function calls", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: new Error("Unauthorized") });
    await expect(requireUserId()).rejects.toThrow("Unauthorized");
    await expect(
      (requireUser as unknown as (opts: { next: (args: { context: Record<string, unknown> }) => unknown }) => Promise<unknown>)({
        next: ({ context }) => context,
      }),
    ).rejects.toThrow("Unauthorized");
  });

  it("passes the verified user id to authenticated server functions", async () => {
    getUser.mockResolvedValue({
      data: {
        user: {
          id: "209986dc-a7f5-4e1b-9996-41b3a69dc6f5",
          email: "dewopticals@gmail.com",
          user_metadata: {},
        },
      },
      error: null,
    });
    expect(await requireUserId()).toBe("209986dc-a7f5-4e1b-9996-41b3a69dc6f5");
    await expect(
      (requireUser as unknown as (opts: { next: (args: { context: Record<string, unknown> }) => unknown }) => Promise<unknown>)({
        next: ({ context }) => context,
      }),
    ).resolves.toEqual({ userId: "209986dc-a7f5-4e1b-9996-41b3a69dc6f5" });
  });
});
