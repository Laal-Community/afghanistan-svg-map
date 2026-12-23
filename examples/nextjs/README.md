# Next.js example / SSR check

A minimal Next.js App Router app that uses `@laal/afghanistan-svg-map`:

- `app/page.jsx`: `<AfghanistanMap />` rendered from a **Server Component**, plus
- `app/client-map.jsx`: a **Client Component** that passes `onProvinceClick`.
- `app/string/page.jsx`: the string API (`createMap`) on the server.

From the repository root, `npm run ssr:next` builds the library, packs it,
installs the tarball into a temporary copy of this app, runs `next build`,
then `next start`, and checks that the server-rendered HTML contains the
`<svg>` and all 34 province ids. CI runs it on Node 20 and 22.

To play with it locally: `npm run build && npm pack` in the root, then here
`npm install ../../laal-afghanistan-svg-map-*.tgz && npm run dev`.
