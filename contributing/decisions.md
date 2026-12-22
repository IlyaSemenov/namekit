# Decisions

## API

- [Explicit locales](decisions/api/explicit-locales.md): every consumer passes its locales to `createParser`, rather than using ready-made functions with an opinionated set of locales.
- [Gender confidence levels](decisions/api/gender-confidence.md): `high` and `medium` by the number of parts that imply the gender, rather than a single confidence, probabilities, a `low` level, or a list of the parts.
- [Generational suffixes](decisions/api/generational-suffixes.md): the parser removes a suffix listed by a locale before matching the patterns and returns it, rather than reading it by a role in the patterns or the evidence of a word, or skipping it.
- [Known-name evidence](decisions/api/known-evidence.md): `WordEvidence.known` marks a family name or patronymic known as a name, which outweighs the form of a word next to a known given name, rather than in every reading or by dropping the family name form in the locale.
- [Name variant lookup](decisions/api/name-variants.md): direct relations in three lists, from variants exported apart from the locales, rather than a flat list, short forms of the same full name, or variants as a part of a locale.
- [Null for absent parts](decisions/api/null-for-absent-parts.md): every field is always present, with `null` for an absent or unknown part, rather than leaving out absent fields, only the rare ones, or those that the chosen locales cannot produce.

## Data

- [Given-name sources](decisions/data/given-name-sources.md): Wikidata and SSA with curated lists, rather than OpenCorpora, russiannames, petrovich, natasha, or BenchCommons.
- [Name variant sources](decisions/data/name-variant-sources.md): lists curated by the authors, ordered by SSA and Wikidata counts, rather than carltonnorthern/nicknames, common_nickname_csv, Wiktionary, or the relations of Wikidata.

## Packaging

- [Locales entry point](decisions/packaging/locales-entry-point.md): the built-in locales in `namekit/locales`, apart from the API, rather than in one entry point with it or in an entry point per locale.

## Testing

- [Package tests on the sources](decisions/testing/package-tests-on-sources.md): the tests resolve the package name to `src/`, and a package test of its own checks the packed package as a consumer installs it, rather than every test on the built package.
