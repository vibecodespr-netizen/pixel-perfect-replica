/** Helpers for /api/auth/$ so read-only session probes degrade to "signed out"
 * instead of turning a missing auth configuration into a 500 on public pages.
 * Sign-in and token-minting endpoints still surface configuration errors. */

const SESSION_PROBES = new Set(["/get-session", "/access-token"]);

export function authSubPath(pathname: string): string {
  const marker = "/api/auth";
  const index = pathname.indexOf(marker);
  if (index < 0) return "";
  const rest = pathname.slice(index + marker.length);
  return rest.startsWith("/") ? rest.slice(1) : "";
}

/** GET /get-session and GET /access-token are read-only browser probes: a
 * negative answer must never reveal or mint a token. */
export function isSessionProbe(method: string, subPath: string): boolean {
  return method.toUpperCase() === "GET" && SESSION_PROBES.has(`/${subPath}`);
}

export async function isConfigurationErrorResponse(response: Response): Promise<boolean> {
  if (response.status !== 500) return false;
  if (!(response.headers.get("content-type") ?? "").includes("application/json")) return false;
  try {
    const body = (await response.clone().json()) as { code?: unknown };
    return body.code === "configuration";
  } catch {
    return false;
  }
}

/** Anonymous response matching the SDK's GET /get-session shape. When auth is
 * unconfigured, the warning keeps the missing production configuration visible
 * without exposing any secrets or tokens. */
export function unauthenticatedProbeResponse(unconfigured = true): Response {
  return new Response(
    JSON.stringify({
      data: null,
      ...(unconfigured ? { warning: "Authentication is not configured on this server; visitors are signed out." } : {}),
    }),
    {
      status: 200,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "private, no-store",
        "x-auth-status": unconfigured ? "unconfigured" : "anonymous",
      },
    },
  );
}
