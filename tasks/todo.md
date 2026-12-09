# Cloudflare Foundation Tasks

## Task 1: Adding secure repository defaults

**Description:** Add standard generated-file/secret ignore rules and a
fail-closed npm dependency-script policy before installing dependencies.

**Acceptance criteria:**
- [ ] Git ignores `node_modules`, build output, local environment files, and
  Wrangler local state.
- [ ] npm dependency lifecycle scripts are disabled by default.
- [ ] The policy does not contain real credentials or tokens.

**Verification:**
- [ ] `npm config get ignore-scripts` reports `true` from the project root.
- [ ] `git check-ignore` confirms representative local secret/build paths are
  ignored.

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
- [ ] Compatible versions of React, Vite, TypeScript, GSAP, and the Cloudflare
  Vite integration are pinned and their official documentation is recorded.
- [ ] `package.json` provides `dev`, `build`, `check`, and `test` scripts.
- [ ] A committed `package-lock.json` supports deterministic installation.

**Verification:**
- [ ] `npm ci` completes from the lockfile.
- [ ] `npm run check` and `npm run build` work after the app shell is added.
- [ ] New dependency install scripts are reviewed before execution and any
  allowed scripts follow the repository's least-privilege install policy.

**Dependencies:** Task 1

**Files likely touched:**
- `package.json`
- `package-lock.json`
- `tsconfig.json`
- `vite.config.ts`
- `index.html`

**Estimated scope:** Medium

## Task 3: Creating the Cloudflare application shell

**Description:** Add the minimal accessible React shell and Cloudflare Worker
entry point configured to serve the built static assets.

**Acceptance criteria:**
- [ ] The app has an original, non-placeholder title and a clear statement of
  its purpose.
- [ ] The Worker serves the Vite build as static assets on Cloudflare.
- [ ] Local development and production build use the documented Vite/Workers
  integration, verified against official docs.
- [ ] No user API key or provider request is accepted by or sent through the
  Worker.

**Verification:**
- [ ] `npm run dev` serves the app locally.
- [ ] `npm run check` and `npm run build` pass.
- [ ] A Worker-level test confirms successful static asset handling.

**Dependencies:** Task 2

**Files likely touched:**
- `src/main.tsx`
- `src/App.tsx`
- `src/worker/index.ts`
- `src/vite-env.d.ts`
- `wrangler.jsonc`

**Estimated scope:** Medium

## Task 4: Hardening and testing Worker responses

**Description:** Add restrictive security headers to Worker responses and
focused tests for those headers and their behavior.

**Acceptance criteria:**
- [ ] Responses include a restrictive Content-Security-Policy and standard
  security headers appropriate to the app shell.
- [ ] CSP does not allow broad wildcard origins or inline execution by default.
- [ ] Tests cover both the required headers and error responses without
  exposing internal details.

**Verification:**
- [ ] `npm test` passes the focused header and Worker tests.
- [ ] Local responses show the expected headers.
- [ ] The provider-key boundary remains browser-to-provider only.

**Dependencies:** Task 3

**Files likely touched:**
- `src/worker/index.ts`
- `src/worker/security-headers.ts`
- `tests/security-headers.test.ts`
- `tests/worker.test.ts`

**Estimated scope:** Medium

## Task 5: Documenting structure and end-to-end workflow

**Description:** Write the requested detailed project-structure explanation
and Mermaid diagram, and align the README with the actual scripts and layout.

**Acceptance criteria:**
- [ ] `docs/architecture.md` explains each major directory and its
  responsibility.
- [ ] A Mermaid diagram shows the planned end-to-end flow across the browser,
  battle providers, model catalog, scheduled refresh, and Cloudflare runtime.
- [ ] Planned, not-yet-implemented modules are clearly labeled.
- [ ] README commands and structure match the implementation.

**Verification:**
- [ ] Mermaid syntax is valid in a compatible renderer or a project-available
  diagram check.
- [ ] Every documented command exists in `package.json`.
- [ ] No implementation details are copied from the FSL-licensed repository.

**Dependencies:** Task 3

**Files likely touched:**
- `docs/architecture.md`
- `README.md`

**Estimated scope:** Small

## Task 6: Verifying and deploying the foundation

**Description:** Run the full foundation checks, audit the dependency tree, and
deploy the public app to the approved `workers.dev` target.

**Acceptance criteria:**
- [ ] Type check, tests, production build, and dependency audit complete with
  no unmitigated reachable critical/high findings.
- [ ] The app deploys successfully to `workers.dev`.
- [ ] The public URL responds successfully with expected security headers.
- [ ] The FSL source repository remains unchanged.

**Verification:**
- [ ] `npm run check`
- [ ] `npm test`
- [ ] `npm run build`
- [ ] `npm audit`
- [ ] `npx wrangler deploy`, followed by an HTTP check of the deployment and
  response headers.

**Dependencies:** Tasks 2, 3, 4, and 5

**Files likely touched:** None expected; deployment metadata may be recorded
in `README.md` if useful.

**Estimated scope:** Small

## Checkpoint: Foundation complete

- [ ] All task acceptance criteria pass.
- [ ] Project structure and Mermaid workflow documentation are present.
- [ ] The deployed app is reachable on `workers.dev`.
- [ ] Human review before beginning the `battle-arena` module spec.
