# Model Battleground

Model Battleground is a public website for comparing AI models on the same
prompt and exploring source-backed model listings. This repository is a
clean-room implementation.

## Current status

The website includes a BYOK battle arena using OpenRouter, a live model and
pricing catalog, and a Cloudflare Worker catalog endpoint. The browser sends
the user's OpenRouter key and prompt directly to OpenRouter; the Worker never
receives either. The catalog is sourced from OpenRouter's public Models API,
including separately sortable Artificial Analysis intelligence and coding
indices where that API reports them. Missing scores are left blank rather than
estimated or combined into a composite rank.

The Cloudflare KV namespace and Monday 06:00 UTC Cron trigger are configured.
The first production deployment is still pending the account's `workers.dev`
subdomain registration; scheduled refresh will become active after deployment.

## Development

Requirements: Node.js 22.12 or newer and npm 11.20.0.

```sh
npm ci
npm run dev
npm run check
npm test
npm run build
npm run preview
```

`npm run deploy` builds the site and deploys the Worker with Wrangler. It
requires an authenticated Cloudflare account. The initial hosting target is
`workers.dev`; no custom-domain or DNS changes are configured.

Dependency lifecycle scripts are disabled in `.npmrc`. Keep that policy in
place when installing or updating dependencies.

## Security boundaries

- The OpenRouter key is held in page memory and is not saved to browser storage.
  The page sends it and the prompt directly to OpenRouter, then the selected
  model provider. Use a restricted key and avoid sending sensitive prompts.
- The Worker accepts only read requests and serves the public catalog; it does
  not proxy or log battle requests.
- Production CSP allows same-origin connections plus the explicit OpenRouter
  origin required for browser-to-provider requests.
- Local Vite development uses a separate CSP allowance for the React refresh
  preamble, loopback HMR, and OpenRouter requests. Development-only allowances
  are not present in production.

See [docs/architecture.md](docs/architecture.md) for the file responsibilities,
trust boundaries, refresh prerequisites, official implementation references,
and end-to-end workflow.
