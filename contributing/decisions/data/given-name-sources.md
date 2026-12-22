# Given-name sources

The given-name dictionaries need names with a reliable gender, including names that are common for both genders, under terms that allow shipping them inside an MIT package that bundlers inline into applications.

## Chosen sources

### English

The dictionary has the 4000 most frequent names of US births from 1940, from the SSA (public domain), without the placeholders that it records for unnamed children.
A name is gendered when one sex has at least 95% of its births.

A curated list replaces the gender of short forms and of names of another gender in other languages.
By the SSA data alone, `Alex` is 96% male, `Andrea` 99% female, and `Sasha` 96% female, which would be confident wrong answers for an Alexandra, an Italian Andrea, or a Russian Sasha.

The list also adds names outside the 4000: `Ilya`, a Russian male name, and those of `enVariants`, mostly short forms, such as `Jen` and `Zach`, except for particles of family names, such as `Del`.
The build does not derive these short forms from the list of name variants, because their genders need judgment: `Whit` is short for `Whitney`, mostly a female name, but is given to boys.

### Russian

The dictionary has the Wikidata given-name items with a Cyrillic native label in Russian or in a language of Russia and its neighbors (CC0): about 1450 names with 0 conflicting genders in the snapshot of 2026-12.

A curated list adds common diminutives and missing names.
Wikidata classifies Саша and Женя as unisex and Никита, Илья, and Кузьма as male, but lacks most diminutives, such as Дима or Маша.

## Alternatives

- OpenCorpora, the dictionary behind pymorphy, has the best Russian gender data: about 12,800 given names with diminutives and names of common gender.
  But it is licensed under CC BY-SA 3.0, so the shipped dictionary would carry share-alike and attribution obligations that bundlers silently drop; its site is down, and only a Wayback Machine copy of 2024 is available.
- datacoon/russiannames (BSD-3-Clause) has frequencies of Russian given names and family names, but its README does not say where the data comes from, and its genders of diminutives are wrong, such as Дима and Слава as female.
- The exception lists of petrovich (MIT) serve declension rather than gender detection and contain wrong genders for it, such as Свитлана as male.
- The first names of natasha (MIT) have no gender, contain inflected forms, such as `владимира`, and would add about 100 kB of raw data.
- BenchCommons/dataset-names publishes no downloadable releases; its Russian names come from Wikidata, and its data is licensed under CC BY 4.0.

Revisit the choice when a source with frequencies of Russian given names under a permissive license appears: frequencies would let the dictionary cover the names of real users rather than the names that have Wikidata items.
