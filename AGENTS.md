# AGENTS.md

Working notes for anyone building on this project.

## Project architecture
- Keep the age check and shared navigation/footer in SiteShell so all marketing and legal routes are consistently gated; mount marketing content only after verification.
- Keep the long-form brand experience at `/` with section anchors, as explicitly requested; contact and legal information have dedicated routes and unique metadata.
- Keep collection data in a browser-safe product module (`src/lib/products.ts`) and photography as local files in `src/assets/` so new flavours can reuse the presentation. Imagery, including can concepts and the front-and-back packaging view below Our Story, lives as local WebP files in `src/assets/`; keep it that way, never as hosted CDN pointers. Cans are concepts, not finished production artwork.
- Newsletter success requires an explicit subscribed=true response from a configured public HTTPS endpoint (`VITE_NEWSLETTER_ENDPOINT`); leave unavailable without configuration to avoid false subscriptions and keep provider credentials server-side.
- Keep the stockist screen at `/availability` under SiteShell with shared navigation links; show an honest empty state until confirmed locations are supplied rather than fabricated search results.
- Keep planned region data in a browser-safe module separate from confirmed stockists so planning coverage cannot imply current retail availability.
- The build is standalone: plain Vite config in `vite.config.ts`, no vendor wrapper. Static hosting builds set `OAKEN_SPA=1` and `OAKEN_BASE` to the deployment subpath.
- Do not commit secrets or `.env` files. There is no database or backend in this repo; do not add one without the user asking.
