# Architecture and workflow

## Current implementation

Model Battleground is a public, content-led website, not an account dashboard.
The current implementation is a React SPA built by Vite and served as static
assets by a Cloudflare Worker. It contains an original landing-page shell,
responsive comparison-flow illustration, reduced-motion-aware GSAP entrance,
and a Worker security baseline. No model calls, API-key form, benchmark data,
catalog endpoint, or scheduled refresh has shipped yet.

## Repository structure

```text
model-battleground/
├── docs/
│   └── architecture.md       # This overview, trust boundaries, and workflow
├── spec/
│   ├── capability-map.md     # Approved product modules and shared constraints
│   └── SPEC-cloudflare-foundation.md
├── src/
│   ├── Site.tsx              # Current public page composition and copy
│   ├── Site.css              # Current design system and responsive layout
│   ├── main.tsx              # React mount and GSAP setup
│   └── worker/
│       ├── index.ts          # Static-asset Worker and request boundary
│       └── security-headers.ts
├── tests/
│   ├── security-headers.test.ts
│   └── worker.test.ts
├── tasks/
│   ├── plan.md               # Foundation delivery plan
│   └── todo.md               # Acceptance criteria and verification status
├── index.html                # SPA document and metadata
├── package.json              # Pinned toolchain and developer commands
├── package-lock.json         # Reproducible npm dependency graph
├── tsconfig.json             # Strict TypeScript checks
├── vite.config.ts            # React and Cloudflare Vite integration
└── wrangler.jsonc            # Worker, static asset, and SPA configuration
```

`dist/` and `.cloudflare/` are generated build output; `.wrangler/` and local
environment files are development state. They are ignored by Git.

## Runtime and trust boundaries

### Static site delivery

The Cloudflare Worker only serves the Vite asset binding. It allows `GET` and
`HEAD`, rejects `/api` paths, and rejects common credential-like header and
query-parameter names before forwarding a request to the asset binding. It
does not make provider calls, accept model request bodies, or act as a proxy.
The `run_worker_first` setting ensures the Worker applies response headers to
the SPA and its assets.

Production responses receive a restrictive CSP, same-origin resource policies,
referrer and permissions policies, MIME-sniffing protection, and clickjacking
protection. HSTS is only added to HTTPS responses. Local Vite development uses
a loopback-only CSP allowance for React's injected refresh preamble and HMR;
the production CSP does not allow inline scripts. GSAP's inline style mutations
are separately permitted through `style-src-attr`.

The production CSP currently sets `connect-src 'self'`. Before browser-to-
provider battles are implemented, the battle module must specify the exact
supported provider origins and add only those origins to `connect-src`.

### Planned provider-key flow

The approved BYOK design keeps keys in page memory and sends them from the
browser directly to provider APIs that support browser-origin requests. A
provider that blocks direct browser calls will be marked unsupported rather
than silently proxied. The Worker must never receive those keys or model
prompts.

### Planned catalog and refresh

Model rankings will be grouped by benchmark/category rather than collapsed
into one composite score. Each metric will include source attribution and
observation/update dates. A scheduled refresh will validate and normalize
source data before publishing a snapshot. The catalog module spec will select
its sources, persistence, stale-data behavior, and read path; these are not
implemented or committed as architecture choices yet.

## End-to-end workflow

Solid nodes and edges describe the shipped foundation. Dashed nodes and dotted
edges are planned and require their own module specs and implementation.

```mermaid
flowchart LR
  visitor[Visitor] --> browser[Browser: public React website]
  browser -->|GET /, scripts, styles| worker[Cloudflare Worker]
  worker -->|ASSETS binding| assets[Vite static assets]
  worker -->|CSP and security headers| browser

  subgraph planned_battle[Planned: battle arena]
    prompt[Shared user prompt]
    keys[Provider keys in page memory]
    adapters[Provider adapters with explicit browser support]
    providers[Supported provider APIs]
    prompt -.-> adapters
    keys -. direct request only .-> adapters
    adapters -. prompt and key never transit the Worker .-> providers
    providers -. independent streamed responses .-> browser
  end
  browser -. future .-> prompt

  subgraph planned_catalog[Planned: model catalog]
    catalogPage[Rankings by benchmark/category]
    snapshot[Validated catalog snapshot]
    catalogRead[Read-only catalog delivery]
    snapshot -.-> catalogRead
    catalogRead -.-> catalogPage
  end
  browser -. future .-> catalogPage

  subgraph planned_refresh[Planned: weekly refresh]
    schedule[Cloudflare scheduled trigger]
    ingest[Source ingestion and normalization]
    sources[Open model and pricing sources]
    validate[Validation, provenance, and freshness checks]
    storage[Catalog persistence: decide in module spec]
    schedule -.-> ingest
    ingest -.-> sources
    sources -.-> validate
    validate -.-> storage
    storage -.-> snapshot
  end

  classDef shipped fill:#d8f09a,stroke:#455b32,color:#14200d;
  classDef planned fill:#f4efe4,stroke:#8d806b,color:#302b24,stroke-dasharray:5 5;
  class visitor,browser,worker,assets shipped;
  class prompt,keys,adapters,providers,catalogPage,snapshot,catalogRead,schedule,ingest,sources,validate,storage planned;
```

## Commands

| Command | Responsibility |
|---|---|
| `npm ci` | Install the committed lockfile with lifecycle scripts disabled |
| `npm run dev` | Start Vite and the local Cloudflare Worker integration |
| `npm run check` | Run strict TypeScript checking |
| `npm test` | Run Vitest unit tests |
| `npm run build` | Type-check and create the Worker and client build output |
| `npm run preview` | Preview the production build locally in the Worker runtime |
| `npm run deploy` | Build and deploy with Wrangler; requires Cloudflare auth |

## Toolchain and source references

The project pins React `19.3.1`, Vite `8.4.2`, TypeScript `7.0.2`, GSAP
`3.15.1`, `@gsap/react` `2.1.2`, `@cloudflare/vite-plugin` `1.72.1`, and
Wrangler `4.172.1`. The Cloudflare Vite plugin is pinned to the stable 1.x
line because this project uses the Wrangler configuration and deployment
workflow; plugin 2.x uses the newer `cloudflare.config.ts` and `cf` CLI
workflow.

- [Cloudflare React + Vite guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/react/)
- [Cloudflare Vite plugin: get started](https://developers.cloudflare.com/workers/vite-plugin/get-started/)
- [Cloudflare Workers SPA routing](https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/)
- [Cloudflare Vite plugin v1-to-v2 migration](https://developers.cloudflare.com/workers/vite-plugin/v2-beta/)
- [Vite guide](https://vite.dev/guide/)
- [React documentation](https://react.dev/learn)
- [TypeScript handbook](https://www.typescriptlang.org/docs/)
- [GSAP React integration](https://gsap.com/resources/React/)
- [npm configuration](https://docs.npmjs.com/cli/v11/using-npm/config)
