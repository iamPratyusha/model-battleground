# Implementation Plan: Cloudflare Foundation

Source spec: [SPEC-cloudflare-foundation.md](../spec/SPEC-cloudflare-foundation.md)

## Overview

Create the original Model Battleground public website foundation using React,
TypeScript, and Vite, hosted by Cloudflare Workers with static assets. The
design is content-led rather than a dashboard-style SaaS interface. Include the
secure runtime baseline, developer commands, and the requested detailed
architecture/workflow documentation. Do not implement battles, provider
adapters, catalog data, or weekly ingestion in this module.

## Architecture Decisions

- Keep the new app in `model-battleground/`; do not modify or use the cloned
  FSL-licensed repository as a source reference.
- Use Cloudflare Workers with static assets and deploy the first version to
  `workers.dev`; no custom-domain or DNS changes are in scope.
- Keep provider API keys out of the Worker; future battle adapters will call
  supported providers directly from the browser using memory-only keys.
- Begin with no persistent database. The model-catalog module will propose and
  approve its own catalog persistence/data-source design.
- Treat the public site as the product: no account dashboard or sign-in flow.
- Verify current Cloudflare, Vite, React, TypeScript, and GSAP documentation
  before selecting package versions or implementation APIs.

## Task List

### Phase 1: Project scaffold

- Add repository ignore rules and disable dependency lifecycle scripts by
  default.
- Establish the npm/TypeScript/Vite/React toolchain and required scripts.
- Add the minimal accessible public website shell and local dev experience.
- Add the Cloudflare Worker/static-assets entry point and deployment config.

### Phase 2: Secure runtime

- Add response security headers and a restrictive initial CSP.
- Add focused tests for security-header behavior and Worker responses.
- Confirm future provider calls can be allowlisted without sending API keys to
  the Worker.

### Phase 3: Architecture documentation

- Write `docs/architecture.md` with directory responsibilities and a Mermaid
  end-to-end workflow overview for the planned product modules.
- Keep project README commands and structure aligned with the implementation.

### Phase 4: Verification and initial deployment

- Run type checks, tests, and production build.
- Deploy to `workers.dev` and verify the live app and response headers.
- Record any findings that belong to later module specs rather than expanding
  this foundation scope.

## Checkpoints

### After project scaffold and secure runtime

- [ ] `npm run check` passes.
- [ ] `npm test` passes.
- [ ] `npm run build` produces a deployable Worker/static asset bundle.
- [ ] Security headers are present locally and on the deployed preview.
- [ ] No user API key or provider request is routed through the Worker.

### Before completion

- [ ] Architecture documentation includes the complete planned workflow and
  Mermaid diagram.
- [ ] The `workers.dev` deployment responds successfully.
- [ ] The FSL source repository remains unchanged.

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Cloudflare's current Vite/Workers integration differs from remembered APIs | High | Verify official documentation and package versions before implementation |
| A strict CSP blocks app assets or future direct provider calls | Medium | Start with same-origin sources; add explicit provider origins only in the battle module spec |
| Direct browser calls are unavailable for a provider due to browser restrictions | Medium | Mark that provider unsupported in-browser; do not silently relay keys through the Worker |
| Architecture documentation describes modules before they ship | Low | Label planned modules and update the diagram as each approved module is implemented |

## Open Questions

- Pin compatible current versions of React, Vite, TypeScript, GSAP, and the
  Cloudflare Vite integration after official-doc review.

## Task List Target

Detailed task acceptance criteria and verification steps are recorded in
`tasks/todo.md`.
