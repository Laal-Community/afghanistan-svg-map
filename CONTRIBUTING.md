# Contributing

Thanks for helping improve `@laal/afghanistan-svg-map`!

1. Fork the repository and create a branch.
2. `npm install`, then make your change.
3. Run `npm run lint`, `npm run format` (Prettier), `npm test` (build + Jest; `npm run test:coverage` for coverage) and `npm run smoke`. Changes to rendering or the React entry: also `npm run size` and `npm run ssr:next` (Next.js SSR check, Node ≥ 20.9).
4. Open a pull request describing the change.

## Names and spellings

Dari and Pashto spellings live in [`src/data/provinces.ts`](./src/data/provinces.ts). If a name is wrong or a more standard spelling exists, open an issue or PR and, if you can, link a source (an official Afghan government page, Wikidata, or a reputable gazetteer).

## Map geometry

Do not edit `src/data/geometry.ts` by hand: it is generated. Change [`scripts/build-data.mjs`](./scripts/build-data.mjs) (simplification level, projection) and run `npm run build:data`. CI checks that the committed file matches the script's output. Only openly licensed boundary sources may be used.

Please follow our [Code of Conduct](./CODE_OF_CONDUCT.md).
