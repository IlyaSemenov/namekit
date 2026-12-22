# Russian name variants

Add `ruVariants` for `createVariantLookup`, so that a search for `Саша` also finds `Александр` and `Александра`.

- `scripts/locales/ru/curated-variants.txt` needs the full names and their common diminutives, such as `Александр: Саша, Саня, Шура`, and spellings, such as `Наталья, Наталия`.
  The curated given names of the locale already list about 60 diminutives, without their full names.
- Lookup should ignore the difference between `ё` and `е`, which `toRussianKey` already does, and return names spelled with `ё`.
- Open question: how to order the full names of a diminutive.
  The build orders them by `loadFrequencies`, but the [Russian sources](../contributing/decisions/data/given-name-sources.md) have no frequencies.
  The order of the curated list could replace them.
- Open question: whether to cover diminutives formed by suffixes, such as `Сашенька` and `Сашка`.
