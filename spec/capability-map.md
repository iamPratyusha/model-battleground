# Capability Map: Model Battleground

Status: approved

This is a clean-room project based on the user's product brief. The existing
FSL-licensed repository is not an implementation reference and will remain
untouched.

| Module id | Responsibility | Depends on |
|---|---|---|
| `cloudflare-foundation` | Original app scaffold, Cloudflare runtime, secure defaults, local and production workflows | — |
| `battle-arena` | Compare selected models on one prompt; memory-only BYOK; streamed outputs and battle metrics | `cloudflare-foundation` |
| `model-catalog` | Source-backed model listings with benchmark, pricing, provenance, update time, and official links | `cloudflare-foundation` |
| `weekly-catalog-refresh` | Scheduled source ingestion, validation, snapshots, and stale-data handling | `model-catalog` |

Build order: `cloudflare-foundation` → `battle-arena` and `model-catalog` →
`weekly-catalog-refresh` → integrated verification and Cloudflare deployment.

## Approved product-wide constraints

- Use original implementation, visual design, and copy; do not reuse code,
  assets, or prose from the FSL-licensed repository.
- Present this as a public content-led website with interactive pages, not an
  account dashboard or sign-in product.
- Keep provider API keys in browser memory only and send them directly to
  providers that support browser requests. Do not persist keys or relay them
  through the app server.
- Make unsupported browser-provider connections explicit rather than silently
  routing keys through a server.
- Rank models by category and benchmark rather than presenting a misleading
  single composite score.
- Show source attribution and observation/update dates for catalog data.
- Use Cloudflare for hosting and the weekly scheduled refresh.
