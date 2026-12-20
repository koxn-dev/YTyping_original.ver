# FORGE TYPE D1 API

This Worker is the only application-facing path to the dedicated `forge-type-db`.
It exposes a small allowlist of prepared-statement operations rather than accepting
arbitrary SQL. The D1 binding is scoped to this database; the Cloudflare account API
token is never used by the Next.js app.

## Local / redeploy

From the repository root:

```bash
pnpm dlx wrangler deploy --config cloudflare/forge-type-data-api/wrangler.jsonc
pnpm dlx wrangler secret put API_SECRET --config cloudflare/forge-type-data-api/wrangler.jsonc
```

The secret must be at least 32 characters. Use a randomly generated value. Never commit
it or put it in a `NEXT_PUBLIC_*` variable.

## Vercel environment

Set these server-only variables for Production (and Preview/Development if desired):

- `FORGE_TYPE_D1_API_URL=https://forge-type-data-api.study-eval-demo.workers.dev`
- `FORGE_TYPE_D1_API_SECRET`: the same value as the Worker `API_SECRET`.

The app's D1 mirroring is disabled until both variables exist. PostgreSQL remains the
source of truth for login, ranking enforcement and the existing UI; D1 is an additional
mirror for daily activity, map completion counts and personal bests. A D1 outage does
not prevent a ranking submission or stats update from succeeding in PostgreSQL.

## Endpoints

All write endpoints except `GET /health` require the server-only bearer secret:

- `POST /v1/stats/typing`
- `POST /v1/stats/ime`
- `POST /v1/map-completion`
- `POST /v1/best-score`

The Worker accepts only typed fields, validates bounds, uses prepared statements and
does not store raw keystrokes, email addresses, OAuth tokens or session cookies.
