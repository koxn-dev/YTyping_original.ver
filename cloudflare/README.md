# Cloudflare D1

The `forge-type-db` database is managed separately from the existing evaluation-platform
databases. Schema changes live in `forge-type-data-api/migrations`.

The Next.js app talks to D1 only through the scoped Worker at
`https://forge-type-data-api.study-eval-demo.workers.dev`. Do not add Cloudflare account
API tokens to the Next.js app. See [Worker setup](./forge-type-data-api/README.md).
