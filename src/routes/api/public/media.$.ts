import { createFileRoute } from "@tanstack/react-router";

// Serves product and blog photos uploaded from the admin area. Only files in the photo store are reachable.
export const Route = createFileRoute("/api/public/media/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? "";
        if (!/^[0-9a-f-]{36}\.(jpg|png|webp|avif)$/.test(path)) return new Response("Not found", { status: 404 });
        const { db } = await import("@/lib/db.server");
        const { data, error } = await db().storage.from("media").download(path);
        if (error || !data) return new Response("Not found", { status: 404 });
        return new Response(data, {
          headers: { "Content-Type": data.type || "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable" },
        });
      },
    },
  },
});
