# Architecture

namekit splits a name into words, finds the evidence that each word gives for each role, and chooses the assignment of roles that the evidence supports best.
The core knows no language: locales supply the evidence and the accepted name orders.

## Modules

- `src/tokenize.ts`: normalizes the input to NFC and splits it into words, initials, the position of a comma, and a generational suffix; rejects input that is not a plain personal name.
- `src/parser.ts`: the core algorithm, `createParser`, and the result types.
- `src/locale.ts`: the `Locale` interface, the extension point for languages, and `defineLocale`, which checks the script, patterns, and suffixes of a locale.
- `src/variants.ts`: `createVariantLookup`, which finds the full names, short forms, and spellings of a given name, and the `VariantDictionary` interface, its extension point for languages.
- `src/locales/index.ts`: the built-in locales and name variants, the entry point `namekit/locales`; `src/index.ts` is the entry point `namekit` of the rest of the public API.
- `src/locales/<locale>/`: a locale: `locale.ts` defines it and exports it under the name of its directory, such as `ru`, `rules.ts` holds its morphology and key normalization, `names.generated.ts` is its generated given-name dictionary, and `variants.ts`, when the locale has name variants, exports them from `variants.generated.ts`, such as `enVariants`.
- `src/dictionary.ts`: builds a lookup from the generated lists of a dictionary.
- `src/variant-dictionary.ts`: builds a `VariantDictionary` from a generated list of name variants.
- `scripts/locales/<locale>/`: the tooling of a locale, which is not part of the package: the sources of its dictionary and the samples of its evaluation.

A module generated from other files has the suffix `.generated`, so that every other module is edited by hand.

Locales depend on the core types, `src/dictionary.ts`, and `src/variant-dictionary.ts`; the core never imports a locale.

## Parsing

1. The generational suffix is taken off the end of the name or of the part before a comma, together with a comma that only sets it off, so patterns and the steps below do not see it.
   A suffix is a word that `Locale.suffixes` of any locale lists, whatever the script of the name, and there is at most one.
   It gives no evidence for the other parts or the gender, and is returned only when some part or the gender is recognized.
   [Generational suffixes](decisions/api/generational-suffixes.md) weighs other ways to describe them.
2. A locale takes part when its `script` matches every letter of a word of the input; a word gets the evidence of every locale whose script matches all its letters, so a word that mixes scripts gets none of its own.
3. Each word gets evidence for the roles `given`, `family`, and `patronymic`, with the gender each implies, from `Locale.analyzeWord`, which gets the word with each hyphen written as `-`.
   A hyphenated word gets the evidence of a given name when it has none of its own and all its parts are given names, and the evidence of a family name when it or its last part has it; each part gets the evidence of the locales of its own script, so `Mary-Мария` has the evidence of a given name, and `Mary-Мария Smith` is read as a given name and a family name.
   Either role takes the gender that the word and its parts share, except that a given name a locale knows whole keeps its own gender.
   When the word and its parts imply different genders, as in `Анна-Иван` or `Петров-Иванова`, an assignment that puts the word in that role has no gender but takes no penalty, which would move the word to a role without evidence, such as `Петров-Иванова И.` read as a given name.
4. Every pattern of every participating locale whose length and comma position match the input yields an assignment of roles, scored in `assignRoles`:
   - a given name in the given name slot: 3;
   - a family name or patronymic that `WordEvidence.known` marks as a known name, in its slot of an assignment whose given name slot holds a word with `given` evidence, including a unisex one: 3;
   - a family name form, or a known family name in another assignment, in the family name slot: 2;
   - a patronymic form, or a known patronymic in another assignment, in the patronymic slot: 2, and the slot rejects any other word;
   - an initial in any slot but the family name: 1;
   - an unknown word in the given name, family name, or middle name slot: 0;
   - words that imply different genders: −3.
5. Assignments with a score of 0 or less are dropped, so every result rests on some evidence.
   So are assignments that put a word with only the form of a patronymic in another slot when another assignment takes it for a patronymic.
   This keeps `Иван Сергеевна` from being read as a given name and an unknown family name.
6. Of the best-scored assignments, a part is returned only when all of them agree on it, and the gender only when all of them imply the same gender without contradictions.
   The gender confidence is `high` when every one of them has at least two gendered parts.

The weights encode an order of reliability rather than probabilities: a known name outweighs the form of a word, which many names share, such as `Галина` with a family name suffix, or, next to a known given name, `Петрович` with the `-ич` of family names such as `Бабич`; a contradiction between words costs as much as a known name, so that a reading whose words contradict each other needs more evidence than a consistent one to win.
Change the weights only together with the tests of `src/parser.test.ts` that cover their interplay.
[Known-name evidence](decisions/api/known-evidence.md) weighs other ways to tell a patronymic from a family name of the same form.

[Gender confidence levels](decisions/api/gender-confidence.md) weighs other forms of the confidence.

The result has every field for every name, with `null` for an absent or unknown part, so that it replaces an earlier result completely; [null for absent parts](decisions/api/null-for-absent-parts.md) weighs leaving such fields out.

## Dictionaries

`scripts/build-dictionaries.ts` generates `src/locales/<locale>/names.generated.ts` as three `|`-separated lists of keys, male, female, and unisex, in the form of `Locale`'s key normalization, such as lowercase with `ё` spelled as `е` for Russian.
[Regenerating dictionaries](development/dictionaries.md) describes the sources and how to update them, and [given-name sources](decisions/data/given-name-sources.md) weighs the rejected ones.

## Name variants

A name variant is a directed relation between a full name and a short form, or a symmetric one between two spellings.
The parser does not use the variants, and a lookup does not use the parser or its dictionaries.

`scripts/build-dictionaries.ts` generates `src/locales/<locale>/variants.generated.ts` from the curated list of the locale.
Each entry holds one full name or spelling with all its spellings and short forms, and the entries go from the most to the least frequent name; the lookup derives the full names of a short form from them, so that they come in the same order.
With several dictionaries, the lookup joins their lists in the order of the dictionaries, without sorting them again.
The build rejects a pair of names related in two ways, so that a dictionary returns a variant in one list only.

[Name variant lookup](decisions/api/name-variants.md) weighs other forms of the API, and [name variant sources](decisions/data/name-variant-sources.md) the sources of the data.

## Bundle size

The built-in locales have an entry point of their own, `namekit/locales`, and a tree-shaking bundler includes only the locales that a consumer imports.
This requires that no module runs code with possible side effects at load: a locale marks the calls that build its dictionary and the call of `defineLocale` with `/* @__PURE__ */`, so that a bundler drops them with an unused locale.
The variants of a locale are an export of their own, apart from the locale, because a bundler cannot drop a part of an object: a consumer that only parses names must not get them in its bundle.

The package has no default parser: a consumer passes the locales to `createParser`, as [explicit locales](decisions/api/explicit-locales.md) explains.

[Locales entry point](decisions/packaging/locales-entry-point.md) records the measurements.
