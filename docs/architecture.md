# Architecture and workflow

## Current implementation

Model Battleground is a public, content-led website, not an account dashboard.
The implementation is a React SPA built by Vite and served as static assets by
a Cloudflare Worker. It contains an original landing page, an in-memory
OpenRouter battle arena, a live model/pricing catalog, a scheduled-refresh
foundation, reduced-motion-aware GSAP entrance, and a Worker security baseline.
The catalog separately ranks available Artificial Analysis intelligence and
coding indices alongside price and context, with source attribution and no
fabricated composite score.

## Repository structure

```text
model-battleground/
├── docs/
│   └── architecture.md       # This overview, trust boundaries, and workflow
├── spec/
│   ├── capability-map.md     # Approved product modules and shared constraints
│   └── SPEC-cloudflare-foundation.md
├── src/
│   ├── features/
│   │   ├── battle/
│   │   │   ├── BattleArena.tsx       # BYOK form, bounded parallel requests, results
│   │   │   ├── BattleForm.tsx        # Key, prompt, consent, model selection form
│   │   │   ├── BattleModelPicker.tsx # Searchable bounded model selection
│   │   │   ├── BattleResults.tsx     # Streaming output and response metrics
│   │   │   └── openrouter-client.ts  # Direct OpenRouter SSE client and cost estimate
│   │   └── catalog/
│   │       ├── ModelCatalog.tsx      # Searchable and sortable public catalog
│   │       ├── normalize.ts          # Upstream validation and safe-link allowlist
│   │       ├── refresh.ts            # Bounded source fetch and KV persistence
│   │       ├── types.ts              # Catalog snapshot contracts
│   │       └── use-catalog.ts        # Same-origin catalog reader
│   ├── shared/
│   │   └── read-bounded-response.ts  # Bounded response reading for external input
│   ├── Site.tsx              # Public page composition and GSAP entrance
│   ├── Site.css              # Landing-page design system and responsive layout
│   ├── main.tsx              # React mount
│   └── worker/
│       ├── index.ts          # Static assets, catalog endpoint, scheduled refresh
│       └── security-headers.ts
├── tests/
│   ├── catalog-normalize.test.ts
│   ├── catalog-refresh.test.ts
│   ├── openrouter-client.test.ts
│   ├── read-bounded-response.test.ts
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

The Cloudflare Worker serves the Vite asset binding and the public
`GET /api/catalog` endpoint. It rejects non-read methods and credential-like
header and query-parameter names. It does not accept or proxy battle requests.
The `run_worker_first` setting ensures the Worker applies response headers to
the SPA and its assets.

Production responses receive a restrictive CSP, same-origin resource policies,
referrer and permissions policies, MIME-sniffing protection, and clickjacking
protection. HSTS is only added to HTTPS responses. Production `connect-src`
allows same-origin requests and only the OpenRouter origin needed by the battle
client. Local Vite development additionally allows React's refresh preamble,
loopback HMR, and OpenRouter requests; the development-only relaxations are not
present in production, which does not allow inline scripts.
GSAP's inline style mutations are separately permitted through
`style-src-attr`.

### BYOK battle flow

The battle UI stores the OpenRouter key in component memory only. It submits
the same bounded prompt to two or three selected models in parallel, directly
to OpenRouter, with an explicit user consent step, no referrer or browser
credentials, redirects blocked, and requests cancellable with a 90-second
timeout. It bounds output to 512 tokens. Provider response text is rendered as
escaped React text; provider error bodies are not shown. Latency and token
usage are displayed when reported, and price is estimated only when the model
listing and response both provide the required values.
Provider responses are capped at 1 MB, and the catalog source response is
capped at 2.5 MB before parsing.
The client streams answer deltas into separate result lanes and records
time-to-first-token. Approximate generation speed is calculated only when the
provider returns completion-token usage.

OpenRouter may route requests to downstream model providers. The API key and
prompt therefore leave the browser and are visible to OpenRouter and the
selected provider. Use a restricted key and avoid sensitive prompts. The
project does not claim that external services do not retain request data.

### Catalog source and scheduled refresh

`GET /api/catalog` reads a validated snapshot from Cloudflare KV and initializes
it from the fixed OpenRouter Models API source when KV is empty. The Worker
refresh handler validates and normalizes upstream data, including model IDs,
prices, trusted links, and available Artificial Analysis indices provided by
the OpenRouter Models API. Catalog data is sorted by one selected metric at a
time; unavailable scores remain blank, and no composite score is fabricated.
The index attribution links to the Artificial Analysis leaderboard.

The production KV namespace binding and Monday 06:00 UTC Cron trigger are
configured in `wrangler.jsonc`. The first deployment is still pending the
account's `workers.dev` subdomain registration; persisted and scheduled
refreshes become active after deployment.

## End-to-end workflow

Solid nodes and edges describe the shipped foundation. Dashed nodes and dotted
edges are planned and require their own module specs and implementation.

```mermaid
flowchart LR
  visitor[Visitor] --> browser[Browser: public React website]
  browser -->|GET /, scripts, styles| worker[Cloudflare Worker]
  worker -->|ASSETS binding| assets[Vite static assets]
  worker -->|CSP and security headers| browser

  subgraph battle[Browser-to-provider battle]
    prompt[Shared user prompt]
    keys[OpenRouter key in page memory]
    client[Bounded OpenRouter client]
    providers[OpenRouter and selected model providers]
    prompt --> client
    keys --> client
    client -->|Direct HTTPS; Worker bypassed| providers
    providers -->|Parallel results| browser
  end
  browser --> prompt

  subgraph catalog[Catalog]
    catalogPage[Searchable model and pricing catalog]
    catalogRead[GET /api/catalog]
    snapshot[Validated KV snapshot]
    catalogPage -->|Same-origin read| catalogRead
    catalogRead --> snapshot
  end
  browser --> catalogPage

  subgraph refresh[Weekly refresh foundation; config pending]
    schedule[Cloudflare Cron trigger]
    ingest[Source ingestion and normalization]
    sources[OpenRouter public Models API]
    schedule --> ingest
    ingest --> sources
    sources --> snapshot
  end

  classDef shipped fill:#d8f09a,stroke:#455b32,color:#14200d;
  class visitor,browser,worker,assets shipped;
  class prompt,keys,client,providers,catalogPage,catalogRead,snapshot,ingest,sources shipped;
  classDef pending fill:#f4efe4,stroke:#8d806b,color:#302b24,stroke-dasharray:5 5;
  class schedule pending;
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
- [OpenRouter Models API](https://openrouter.ai/docs/api_reference/models.md)
- [Artificial Analysis model leaderboard](https://artificialanalysis.ai/leaderboards/models)
- [OpenRouter chat completions API](https://openrouter.ai/docs/api/api-reference/chat/create-a-chat-completion)
- [OpenRouter streaming](https://openrouter.ai/docs/api-reference/streaming)
- [OpenRouter API key security](https://openrouter.ai/docs/faq#should-i-use-a-separate-api-key-for-each-application)
