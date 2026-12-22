# Locales entry point

The package has two entry points.
`namekit` exports the functions of the API, such as `createParser` and `createVariantLookup`, and the public types.
`namekit/locales` exports the built-in locales and name variants, such as `en` and `enVariants`.
It also exports the types that these values reference, such as `Locale` and `NameVariants`, so that a consumer that imports only this entry point can name these types in its declarations.

```ts
import { createParser } from "namekit"
import { en, ru } from "namekit/locales"
```

Locale identifiers such as `en` and `ru` could clash with API names if both shared an entry point.
A separate entry point gives the locales a namespace of their own, and a consumer still imports all locales it needs in one statement.
Bundlers that tree-shake drop the locales that a consumer does not import from `namekit/locales`, as long as no module runs code with possible side effects at load, as the [architecture](../../architecture.md#bundle-size) requires.

The measurements below are for minified, gzipped bundles of a consumer of the built package, produced with Bun and Rolldown on 2026-12-18.
With `createParser` alone, the bundle takes about 1.5 kB.
Adding a single locale increases its size by about:

- `en`: 12 kB;
- `ru`: 8.2 kB.

The sizes are the same as with the locales exported from `namekit`.

The alternatives:

- One entry point for the parser and the locales saves a consumer an import statement, but puts the identifiers of locales and the names of the API in one namespace.
- An entry point per locale, such as `namekit/locales/ru`, would keep an unused locale out of a bundle even with a bundler that does not tree-shake, but would add an entry point to maintain with every locale and an import statement to write for every locale a consumer uses.

Revisit the choice when a consumer's bundler fails to drop an unused locale.
