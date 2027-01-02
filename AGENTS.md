# DEW OPTICALS — Repository Guidelines

DEW OPTICALS is an independent TanStack Start application backed by the owner's
own Supabase project. It does not depend on any external app-builder runtime,
auth proxy, cloud proxy, or managed AI gateway.

## Architecture
- `src/routes/` — TanStack Start file routes and server routes.
- `src/lib/*.server.ts` — trusted server-only data layer (uses `db()` from
  `src/lib/db.server.ts`). Never import `.server.ts` modules from client code.
- `src/lib/private.functions.ts` / `public.functions.ts` — server functions with
  explicit input validation and authorization.
- `src/integrations/supabase/client.ts` — browser/SSR Supabase Auth client using
  the publishable key only.
- `src/integrations/auth/` — session hook and SSR session loader.
- `drizzle/migrations/` — version-controlled PostgreSQL schema and RLS policies.

## Security rules
- Never commit `.env` or secret values. Use `.env.example` as the variable reference.
- Service-role / secret keys are server-only (`SUPABASE_SERVICE_ROLE_KEY` or
  `SUPABASE_SECRET_KEY`), never bundled for the browser or logged.
- Never trust client-provided roles. All admin/staff operations must verify the
  session token with Supabase Auth and check `user_roles` on the server.
- Public pages must render even when authentication or site data is unavailable.

## Development
```sh
npm install
npm run dev
npx tsc --noEmit
npm test
npm run build
```

Database migrations are applied to the owner's Supabase PostgreSQL database
using `DATABASE_URL` (or `SUPABASE_DB_URL`) with `npx drizzle-kit migrate`.
