# Model Battleground

Model Battleground is a public website for comparing AI models on the same
prompt and exploring source-backed model rankings. This repository is a
clean-room implementation; the battle arena, model catalog, and weekly refresh
are planned modules and are not implemented yet.

## Current status

The current release is the public website shell and Cloudflare foundation. It
does not send provider requests, collect API keys, or publish benchmark data.
The Worker serves static files only and rejects API routes, non-read requests,
and requests with credential-like headers or query parameters.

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

- Production credentials and model prompts are not stored or relayed by this
  project.
- Future BYOK support is limited to provider APIs that can be called safely
  from a browser. Keys will stay in page memory and go directly to those
  providers.
- Production CSP allows same-origin connections only until a future provider
  module adds an explicit provider-origin allowlist.
- Local Vite development uses a separate CSP allowance for the React refresh
  preamble and loopback HMR. That allowance is not present in production.

See [docs/architecture.md](docs/architecture.md) for the file responsibilities,
security model, official implementation references, and the planned end-to-end
workflow.
