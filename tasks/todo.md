# Cloudflare Foundation Tasks

## Task 1: Adding secure repository defaults

**Description:** Add standard generated-file/secret ignore rules and a
fail-closed npm dependency-script policy before installing dependencies.

**Acceptance criteria:**
- [x] Git ignores `node_modules`, build output, local environment files, and
  Wrangler and Cloudflare Vite local state.
- [x] npm dependency lifecycle scripts are disabled by default.
- [x] The policy does not contain real credentials or tokens.

**Verification:**
- [x] `npm config get ignore-scripts` reports `true` from the project root.
- [x] `git check-ignore` confirms representative local secret/build paths and
  Cloudflare Vite output/state paths are ignored.

**Dependencies:** None

**Files likely touched:**
- `.gitignore`
- `.npmrc`

**Estimated scope:** Small

## Task 2: Establishing the web toolchain

**Description:** Verify current official documentation for the selected stack,
then create a reproducible npm, TypeScript, React, and Vite project setup with
the commands approved in the foundation spec.

**Acceptance criteria:**
- [x] Compatible versions of React, Vite, TypeScript, GSAP, and the Cloudflare
  Vite integration are pinned and their official documentation is recorded.
- [x] `package.json` provides `dev`, `build`, `check`, and `test` scripts.
- [x] A committed `package-lock.json` supports deterministic installation.

**Verification:**
- [x] `npm ci` completes from the lockfile.
- [x] `npm run check` and `npm run build` work after the site shell is added.
- [x] New dependency install scripts are reviewed before execution and any
  allowed scripts follow the repository's least-privilege install policy.

**Dependencies:** Task 1

**Files likely touched:**
- `package.json`
- `package-lock.json`
- `tsconfig.json`
- `vite.config.ts`
- `index.html`

**Estimated scope:** Medium

## Task 3: Creating the public website shell

**Description:** Add the original public website shell with responsive,
content-led presentation and a reduced-motion-aware GSAP entrance.

**Acceptance criteria:**
- [x] The website has a clear title and purpose, and no fabricated benchmark or
  model-performance values.
- [x] The page reads as a public product website, not an account dashboard.
- [x] The UI is keyboard-accessible and responsive at desktop and mobile widths.
- [x] GSAP animation is scoped, cleaned up, and disabled for reduced motion.
- [x] Unit tests verify the main heading and honest setup status.

**Verification:**
- [x] `npm test -- src/Site.test.tsx` passes.
- [x] `npm run check` and `npm run build` pass.
- [x] Browser inspection confirms responsive layout and no console errors.

**Dependencies:** Task 2

**Files likely touched:**
- `src/main.tsx`
- `src/Site.tsx`
- `src/Site.css`
- `src/Site.test.tsx`

**Estimated scope:** Medium

## Task 4: Configuring Cloudflare static hosting

**Description:** Add the Cloudflare Worker entry point and static-asset
configuration using the official Vite plugin integration.

**Acceptance criteria:**
- [x] The Worker serves the Vite build as static assets on Cloudflare.
- [x] Local development and production build use the documented Vite/Workers
  integration.
- [x] No user API key or provider request is accepted by or sent through the
  Worker.

**Verification:**
- [x] `npm run dev`, `npm run check`, and `npm run build` pass.
- [x] A Worker-level test confirms successful static asset handling.

**Dependencies:** Tasks 2 and 3

**Files likely touched:**
- `src/worker/index.ts`
- `wrangler.jsonc`
- `tests/worker.test.ts`

**Estimated scope:** Small

## Task 5: Hardening and testing Worker responses

**Description:** Add restrictive security headers to Worker responses and
focused tests for those headers and their behavior.

**Acceptance criteria:**
- [x] Responses include a restrictive Content-Security-Policy and standard
  security headers appropriate to the app shell.
- [x] CSP does not allow broad wildcard origins or inline script execution by
  default.
- [x] Tests cover both the required headers and error responses without
  exposing internal details.

**Verification:**
- [x] `npm test` passes the focused header and Worker tests.
- [x] Local responses show the expected headers.
- [x] The provider-key boundary remains browser-to-provider only.

**Dependencies:** Task 4

**Files likely touched:**
- `src/worker/index.ts`
- `src/worker/security-headers.ts`
- `tests/security-headers.test.ts`
- `tests/worker.test.ts`

**Estimated scope:** Medium

## Task 6: Documenting structure and end-to-end workflow

**Description:** Write the requested detailed project-structure explanation
and Mermaid diagram, and align the README with the actual scripts and layout.

**Acceptance criteria:**
- [x] `docs/architecture.md` explains each major directory and its
  responsibility.
- [x] A Mermaid diagram shows the planned end-to-end flow across the browser,
  battle providers, model catalog, scheduled refresh, and Cloudflare runtime.
- [x] Planned, not-yet-implemented modules are clearly labeled.
- [x] README commands and structure match the implementation.

**Verification:**
- [x] Mermaid syntax is valid in a compatible renderer or a project-available
  diagram check.
- [x] Every documented command exists in `package.json`.
- [x] No implementation details are copied from the FSL-licensed repository.

**Dependencies:** Tasks 3 and 4

**Files likely touched:**
- `docs/architecture.md`
- `README.md`

**Estimated scope:** Small

## Task 7: Verifying and deploying the foundation

**Description:** Run the full foundation checks, audit the dependency tree, and
deploy the public app to the approved `workers.dev` target.

**Acceptance criteria:**
- [x] Type check, tests, production build, and dependency audit complete with
  no unmitigated reachable critical/high findings.
- [ ] The app deploys successfully to `workers.dev` (blocked until the
  Cloudflare account's `workers.dev` subdomain is registered).
- [ ] The public URL responds successfully with expected security headers.
- [ ] The FSL source repository remains unchanged.

**Verification:**
- [x] `npm run check`
- [x] `npm test`
- [x] `npm run build`
- [x] `npm audit`
- [ ] `npx wrangler deploy`, followed by an HTTP check of the deployment and
  response headers.

**Dependencies:** Tasks 2, 3, 4, 5, and 6

**Files likely touched:** None expected; deployment metadata may be recorded
in `README.md` if useful.

**Estimated scope:** Small

## Product modules delivered

- [x] Browser-only OpenRouter BYOK arena with consent, request bounds,
  cancellation, timeout, streaming responses, time-to-first-token,
  approximate generation speed, token usage, and key-memory-only handling.
- [x] Searchable/sortable public model and pricing catalog sourced from
  OpenRouter; no fabricated benchmark values.
- [x] Add source-backed Artificial Analysis indices from the OpenRouter Models
  API; unavailable metrics are omitted, and each available benchmark is ranked
  separately.
- [x] Cloudflare KV catalog persistence and Monday 06:00 UTC scheduled refresh
  configured for production.
- [ ] Deploy and verify the weekly refresh after registering the account's
  `workers.dev` subdomain.

## Checkpoint: Foundation complete

- [ ] All task acceptance criteria pass.
- [ ] Project structure and Mermaid workflow documentation are present.
- [ ] The deployed app is reachable on `workers.dev`.
- [ ] Human review before beginning the `battle-arena` module spec.
