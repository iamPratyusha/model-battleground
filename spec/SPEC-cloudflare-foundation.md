# Spec: Cloudflare Foundation — V1

Status: approved

## Objective

Create the clean-room foundation for Model Battleground in a new project
directory, separate from the FSL-licensed source repository. Establish a
Cloudflare-deployable public website with a content-led visual direction, not a
dashboard-style SaaS interface. The finished site will include interactive
battle and model-ranking pages, but those features and scheduled data
ingestion are covered by their own module specs.

The website's visual identity and implementation must be original. Visitors do
not need user accounts. The first release is hosted on Cloudflare at a
`workers.dev` URL. A custom domain can be considered later with the user's
approval.

## Tech Stack

- TypeScript and React for the client application.
- Vite for development and production builds.
- GSAP for purposeful interface motion, with reduced-motion support.
- Cloudflare Workers with static assets for hosting.
- npm with committed lockfile; pin compatible dependency versions during
  implementation after checking current official documentation.

The selected stack is a proposal for this spec; framework APIs and version
details must be verified against official documentation before implementation.

## Commands

The project must provide these full commands:

```sh
npm run dev
npm run build
npm run check
npm test
npx wrangler deploy
```

## Project Structure

```text
model-battleground/
├── docs/
│   └── architecture.md   # Detailed structure and end-to-end Mermaid workflow
├── spec/                 # Approved capability map and module specs
├── src/
│   ├── site/             # Public site shell, navigation, and page composition
│   ├── components/       # Shared accessible UI components
│   ├── features/
│   │   ├── battle/       # Model battle UI and provider adapters
│   │   └── catalog/      # Model catalog and ranking UI
│   ├── styles/           # Original design tokens and global styles
│   └── worker/           # Cloudflare Worker and scheduled-job entry points
└── tests/                # Unit and integration tests
```

## Code Style

Use strict TypeScript, named exports, descriptive domain types, explicit
boundary validation, and small focused React components. Keep provider secrets
out of persistent browser storage and server state.

```ts
type ProviderRequest = {
  apiKey: string;
  modelId: string;
  prompt: string;
};

function isValidProviderRequest(value: unknown): value is ProviderRequest {
  if (typeof value !== "object" || value === null) return false;

  const request = value as Record<string, unknown>;
  return (
    typeof request.apiKey === "string" &&
    typeof request.modelId === "string" &&
    typeof request.prompt === "string"
  );
}
```

The example illustrates boundary validation only; implementation should prefer
the project's chosen schema-validation approach rather than duplicating
validation logic.

## Testing Strategy

- Use Vitest for focused unit and Worker-handler tests.
- Run `npm run check` for TypeScript and framework-level diagnostics.
- Run `npm run build` to verify the deployable Worker/static asset bundle.
- Verify security headers and the deployed `workers.dev` URL before release.
- Do not add a test framework solely for this spec if a compatible project
  setup is selected during implementation; any deviation must be documented.

## Boundaries

- Always:
  - Keep this project separate from the FSL-licensed repository.
  - Use original code, design, and copy.
  - Validate external input at boundaries and encode rendered output.
  - Keep API keys in browser memory only; never log or persist them.
  - Respect `prefers-reduced-motion`.
  - Add appropriate security headers and restrict network destinations.
- Ask first:
  - Persisting API keys or sending them through a Cloudflare Worker.
  - Adding user accounts, analytics, or other third-party integrations.
  - Connecting a custom domain or making DNS changes.
  - Enabling shared prompt/result storage or public battle sharing.
- Never:
  - Copy or adapt the FSL repository's source, assets, or prose.
  - Commit credentials, API keys, or other secrets.
  - Store provider keys in `localStorage`, `sessionStorage`, cookies, or a
    server-side database.
  - Deploy a key-relay service without a separately approved security design.

## Success Criteria

- A new independent project exists under `model-battleground/`; the cloned
  FSL repository remains unchanged.
- The website can run locally and build for Cloudflare Workers with static
  assets.
- The project has the commands listed above and a committed dependency lockfile.
- `docs/architecture.md` explains the project structure and end-to-end workflow
  with a Mermaid diagram, including the planned battle, catalog, and refresh
  boundaries.
- Default response headers include a restrictive, reviewed Content-Security-
  Policy and standard security headers.
- No production domain or DNS is modified without explicit approval.
- Framework-specific implementation patterns are verified against official
  documentation before code is written.

## Out of Scope (Deferred)

- Model battle UI, provider integrations, streaming, and battle metrics; covered
  by `battle-arena`.
- Model rankings, benchmark data, price data, source citations, and official
  model links; covered by `model-catalog`.
- Weekly external data ingestion and scheduled execution; covered by
  `weekly-catalog-refresh`.
- Authentication, server-side key handling, persistent key storage, analytics,
  monetization, and public battle sharing.

## Open Questions

- Which current compatible versions of React, Vite, TypeScript, and GSAP should
  be pinned? Verify against official documentation during implementation.
