# Contributing

Thanks for helping improve `afghanistan-svg-map`!

1. Fork the repository and create a branch.
2. `npm install`, then make your change.
3. Run `npm test` (build + Jest) and `npm run smoke`.
4. Open a pull request describing the change.

## Names and spellings

Dari and Pashto spellings live in [`src/data/provinces.ts`](./src/data/provinces.ts). If a name is wrong or a more standard spelling exists, open an issue or PR and, if you can, link a source (an official Afghan government page, Wikidata, or a reputable gazetteer).

## Map geometry

Do not edit `src/data/geometry.ts` by hand: it is generated. Change [`scripts/build-data.mjs`](./scripts/build-data.mjs) (simplification level, projection) and run `npm run build:data`. CI checks that the committed file matches the script's output. Only openly licensed boundary sources may be used.

Please follow our [Code of Conduct](./CODE_OF_CONDUCT.md).
