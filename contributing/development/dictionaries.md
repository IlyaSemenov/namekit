# Dictionaries

Each locale keeps the tooling of its dictionary and evaluation in `scripts/locales/<locale>/`:

- `dictionary.ts` exports `dictionary`, the `DictionarySource` of `scripts/lib/dictionary.ts`: how to load the source names and how to normalize a name to a key.
- `curated-given-names.txt` corrects the dictionary built from the source data: it adds names that the dictionary lacks and replaces genders that the source states wrongly.
- `curated-variants.txt`, when the locale has name variants, lists the spellings of names and their short forms.
  Such a locale also needs `loadFrequencies` in its `DictionarySource`.
- `evaluation.ts` exports `evaluation`, the `EvaluationSetup` of `scripts/lib/evaluation.ts`: how to find the family name in a label, and in which forms the names are written, such as family name first or with initials.
- `people.rq` selects people from Wikidata for the evaluation, and `people.csv` is its committed snapshot.
- A locale may also keep the sources of its dictionary here, such as `ru/given-names.rq` and its committed snapshot `ru/given-names.csv`.

The scripts process every directory of `scripts/locales/`, so a new locale needs this directory beside its `src/locales/<locale>/`.

## Regenerating dictionaries

Run `bun run dictionaries` after changing the sources or a curated list of a locale, or `scripts/build-dictionaries.ts`.
It writes `src/locales/<locale>/names.generated.ts` and prints the number of names of each gender.
For a locale with `curated-variants.txt`, it also writes `variants.generated.ts` beside it and prints the number of full names and spellings in it.
Never edit the generated files by hand.

Run `bun run dictionaries --refresh` to query online sources again and update their snapshots; review the diff of the snapshots, because Wikidata changes over time.

## Current sources

### `en`

The dictionary comes from the SSA data on given names of US births, downloaded from a pinned Wayback Machine copy into `.cache/` and checked by its SHA-256.
The build drops the placeholders that the data records for children registered without a name, such as `Unknown` and `Baby`, then keeps the 4000 most frequent names since 1940.

The same data orders the name variants.

### `ru`

The dictionary comes from `given-names.csv`, the snapshot of the Cyrillic given names of Wikidata that `given-names.rq` selects.

The snapshot `name-frequencies.csv` orders the name variants: it has the number of people in Wikidata with each full name and spelling of `curated-variants.txt`.
The build queries Wikidata for the names that this snapshot lacks and drops those that left the list, so commit the snapshot with the list.

## Curating names

- Add a name to `curated-given-names.txt` when the generated dictionary lacks a common name, including a name that the source ranks below the names it keeps, or when the source states a gender too confidently, such as a diminutive of both a male and a female name, or a name of another gender in another language.
- Mark a name `u` when it is common for both genders; namekit then returns no gender for it alone.
- Remove an entry that the script reports as repeating the source data.

## Curating name variants

The header of `curated-variants.txt` describes its format.

- Add names from `curated-variants.txt` that the dictionary lacks to `curated-given-names.txt`, except for family name particles, such as `Del` in `Del Toro` for `en`.
- Prefer precision to coverage: add a short form only when people with the full name commonly go by it today.
- Order short forms by how common they are for the full name, by judgment.
- When adding a spelling of a short form, such as `Katy` for `Katie`, also add it to the full names that it is short for: the build does not derive this, because it would relate `John` to `Jonathan` through `Jon`.
- Relate names that differ only in spelling on a line without a colon when they do not share all their short forms, such as `Jeffrey, Geoffrey`.
- Do not copy names from a source that [name variant sources](../decisions/data/name-variant-sources.md) rejects.

The rules of each locale:

- `en`:
  - Relate names as spellings only when they are pronounced alike: `Alexandra` and `Alexandria` are different names.
  - Do not take the order of short forms from the frequencies of births: they count the names registered at birth, where `Bobby` is more frequent than `Bob`, and `Bob` than `Rob`.
- `ru`:
  - Relate as spellings also the forms of one name that people use for the same person, such as `Наталья` and `Наталия` or `Даниил` and `Данила`.
  - Leave out short forms that a suffix makes from another short form, such as `Сашка` or `Серёга`, unless the form is the usual short form of the name, such as `Вадик` or `Андрюша`.

## Evaluating

Run `bun run evaluate` after changing the given-name dictionaries or the parsing algorithm, and compare its output with the [last results](#last-results).
It writes the names of people from Wikidata in each form of the locale and parses them with a parser of the locale alone.
These people are other Wikidata items than the given-name items of the Russian dictionary.
For each form, it compares the given name, the family name, and the patronymic with the parts of the sample, but not the middle names.
For each of these parts, it reports the share of the names that have the part in which namekit found it, and the share of the found parts that are correct; a part found in a name without it counts as wrong.
For the gender, which every sample has, it reports the share of the names in which namekit found it, and the share of those that are correct, also by confidence.
`bun run evaluate --refresh` queries Wikidata again and updates the snapshots `people.csv`.
A Wikidata query that runs longer than a minute fails with a timeout; the scripts keep the snapshot when the response has a failed status, other columns, no rows, or rows of another length, so review the diff of a refreshed snapshot.
Run a failed query again later, when the query service is less loaded.

For a three-word Russian label, the evaluation takes the middle word for the patronymic when it ends in `-ич`, `-вна`, or `-чна`; review these patronymics after refreshing the snapshots.

The samples consist of people with a Wikidata item for their given name, so they may hold more common names than real users do and overstate coverage; they are useful to compare changes and to find wrong results, not to promise numbers.

### Last results

Each cell gives the share of the names with the part in which namekit found it, then the share of the found parts that are correct.
A count such as `3 wrong` means that namekit found the part in names without it, and an empty cell means that the names do not have the part and namekit found none.

| Form                                      | Names | Given name   | Family name  | Patronymic  | Gender       |
| ----------------------------------------- | ----: | ------------ | ------------ | ----------- | ------------ |
| `en`, given name                          |  2023 | 90.1%, 100%  |              |             | 80.0%, 99.3% |
| `en`, as written                          |  2023 | 90.1%, 100%  | 90.3%, 99.7% |             | 80.0%, 99.3% |
| `en`, family name, comma, given name      |  2007 | 90.2%, 100%  | 90.3%, 100%  |             | 80.1%, 99.3% |
| `en`, initial, family name                |  2023 |              | 100%, 100%   |             | none found   |
| `ru`, given name                          |  1485 | 97.4%, 100%  |              |             | 97.3%, 100%  |
| `ru`, given name, family name             |  1485 | 98.7%, 99.9% | 97.9%, 99.9% | 2 wrong     | 98.2%, 99.9% |
| `ru`, family name, given name             |  1485 | 98.7%, 99.9% | 98.7%, 99.9% |             | 98.2%, 99.9% |
| `ru`, given name, patronymic, family name |  1077 | 100%, 100%   | 100%, 100%   | 100%, 100%  | 99.9%, 100%  |
| `ru`, family name, given name, patronymic |  1077 | 100%, 100%   | 100%, 100%   | 100%, 100%  | 99.9%, 100%  |
| `ru`, given name, patronymic              |  1077 | 100%, 100%   |              | 95.4%, 100% | 98.8%, 100%  |
| `ru`, family name, initials               |  1485 | 1 wrong      | 96.4%, 100%  |             | 79.7%, 99.7% |

- English genders have medium confidence only; the wrong ones are mostly of women with names that are mostly male, such as `Ryan` or `Spencer`.
- Without a family name, a male patronymic is found only when the given name it is formed from is derived and is a male name of the dictionary, and the given name before it is known too; otherwise its role stays unknown, as the word keeps the family name form of `-ич`, such as `Бабич`.
  After a known male or unisex given name, a family name with the form of such a patronymic, such as `Абрамович` in `Роман Абрамович`, is read as a patronymic.
