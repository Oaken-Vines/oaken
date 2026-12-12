# OAKEN

Marketing website for OAKEN, a premium botanical sparkling alcoholic beverage
brand in development. Nature, with a little sparkle.

The first collection is a concept still being refined, not a product on sale:
BLOOM (hibiscus, blood orange, ginger), SUNWILD (pineapple, lemongrass,
baobab) and ROOT (tamarind, bitter orange, kola).

## Routes

- `/` Brand story, philosophy, collection, ingredients and launch list signup.
- `/collection` Each blend in detail.
- `/availability` Planned launch regions, honestly marked as not yet available.
- `/contact`, `/privacy`, `/terms` Contact and legal pages.

Every route sits behind age verification for the United States and Canada,
with province-specific minimum ages.

## Development

Built with TanStack Start (React 19), Vite and Tailwind CSS. Package manager
is Bun.

```sh
bun install
bun run dev      # local development server
bun run build    # production server build (nitro, .output/)
bun run test     # vitest suite
bun run lint
```

Static hosting build (for example GitHub Pages under a subpath):

```sh
OAKEN_SPA=1 OAKEN_BASE=/oaken/ bun run build
```

This produces a static SPA shell at `.output/public/_shell.html`. Copy it to
`index.html` (and `404.html` for client-side routing) when publishing.

## Launch list

The signup form posts to the endpoint in `VITE_NEWSLETTER_ENDPOINT` when that
variable is set at build time. The endpoint must be a public HTTPS URL that
validates consent, rate-limits submissions, keeps provider credentials
server-side, and returns JSON with `subscribed: true` only after the provider
confirms the subscription. With no endpoint configured, the form shows an
honest unavailable state and never reports a false success.

## Imagery

All imagery, including the BLOOM, SUNWILD and ROOT can concepts and the
front-and-back packaging view, is stored locally as WebP files in
`src/assets/`. The cans and packaging are concepts in development, not
finished production artwork.
