# Routes

TanStack Start file-based routing. Every `.tsx` file in this directory is a
route; `__root.tsx` is the app shell and must keep `<Outlet />`.
`routeTree.gen.ts` is auto-generated. Do not edit it by hand.

Current routes: `/` (index), `/collection`, `/availability`, `/contact`,
`/privacy`, `/terms`. All render inside SiteShell, which owns the age check
and shared navigation and footer.
