import { createMiddleware } from "@tanstack/react-start";

/** Requires a signed-in user and passes their id to the server function. The id comes from the sign-in session, never from the browser. */
export const requireUser = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const { requireUserId } = await import("./db.server");
  return next({ context: { userId: await requireUserId() } });
});
