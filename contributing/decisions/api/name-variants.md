# Name variant lookup

A search for `Bill Smith` should also find `William Smith`, ranked below an exact match.
The caller needs to know how a returned name relates to the typed one, to rank and limit each relation, and an application that only parses names must not pay for the data.

`createVariantLookup` takes one or more variant dictionaries, and its `getVariants` returns the direct relations of a name in three lists:

```ts
const { getVariants } = createVariantLookup([enVariants])

getVariants("Bill") // { fullNames: ["William"], shortForms: [], spellings: [] }
```

The variants of a language are an export of `namekit/locales` apart from its locale, which a tree-shaking bundler drops when it is unused.
A consumer of `createParser` and a locale alone gets none of the variants.

The size of the variants with the lookup, in a minified, gzipped bundle produced with Bun:

- `enVariants`: about 9 kB.
- `ruVariants`: about 3 kB.

## Alternatives

- A flat list of names is simpler to pass to a query, but hides which names are full ones, and treats a spelling as a short form.
- A fourth list with the other short forms of the same full name, such as `Will` for `Bill`, saves a caller a second lookup.
  But these are weak guesses, such as `Al` for `Bert` through `Albert`, and a caller that wants them can look up each full name.
- Variants as a part of `Locale` would need no second list of languages, but would add their data to every bundle that has the locale.
- An entry point for the variants would keep them out of a bundle even without tree-shaking, but would add an entry point to maintain, as [the locales entry point](../packaging/locales-entry-point.md) weighs for the locales.
- An encoding that stores each group of spellings once, with a rank for each name, makes the gzipped English data about a quarter smaller, not counting the code that reads it, but needs a sort at load and a format that is harder to read and check.
  Revisit it when the size of the variants matters to a consumer.
