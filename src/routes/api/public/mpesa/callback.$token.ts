import { createFileRoute } from "@tanstack/react-router";

// Safaricom calls this address with the result of an M-Pesa prompt. The secret in the path proves the caller
// received it from us, and the result is matched to a payment we started.
export const Route = createFileRoute("/api/public/mpesa/callback/$token")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const expected = process.env["MPESA_CALLBACK_TOKEN"];
        if (!expected || params.token.length !== expected.length || params.token !== expected) {
          return new Response("Unauthorized", { status: 401 });
        }
        try {
          const body: unknown = await request.json();
          const { recordMpesaCallback } = await import("@/lib/shop.server");
          await recordMpesaCallback(body);
        } catch (error) {
          console.error("M-Pesa callback failed", error);
          return Response.json({ ResultCode: 1, ResultDesc: "Failed" }, { status: 500 });
        }
        return Response.json({ ResultCode: 0, ResultDesc: "Accepted" });
      },
    },
  },
});
