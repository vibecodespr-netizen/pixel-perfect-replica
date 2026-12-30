import { createFileRoute } from "@tanstack/react-router";
import {
  authSubPath,
  isConfigurationErrorResponse,
  isSessionProbe,
  unauthenticatedProbeResponse,
} from "@/lib/auth-route-resilience";

async function handle(request: Request) {
  const subPath = authSubPath(new URL(request.url).pathname);
  const probe = isSessionProbe(request.method, subPath);
  try {
    const { lovable } = await import("@/integrations/lovable.server");
    const routes = lovable.auth.routes();
    const handler = request.method === "GET" ? routes.server.handlers.GET : routes.server.handlers.POST;
    const response = await handler({ request });

    // Read-only probes answer "signed out" when auth is unconfigured, so public
    // pages and hydration never fail on a configuration error.
    if (probe && (await isConfigurationErrorResponse(response))) {
      console.error("Auth server configuration is missing; session probes return signed out while sign-in remains unavailable");
      return unauthenticatedProbeResponse(true);
    }
    // GET /access-token is not an SDK endpoint (POST only); answer anonymous
    // instead of a 404 so stale browser probes do not log errors.
    if (probe && subPath === "/access-token" && response.status === 404) {
      return unauthenticatedProbeResponse(false);
    }
    return response;
  } catch (error) {
    console.error("Auth request failed unexpectedly", error instanceof Error ? error.name : "unknown error");
    if (probe) return unauthenticatedProbeResponse(true);
    return new Response(
      JSON.stringify({
        code: "configuration",
        message: "Sign-in isn't set up on this site. If you own this site, check the server logs for details.",
      }),
      { status: 500, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "private, no-store" } },
    );
  }
}

export const Route = createFileRoute("/api/auth/$")({
  server: {
    handlers: {
      GET: ({ request }) => handle(request),
      POST: ({ request }) => handle(request),
    },
  },
});
