# Name variant sources

Name variants need directed relations between full names and short forms, without equivalents in other languages, under terms that allow shipping them inside an MIT package.

## Chosen source

- English: a list that the namekit authors curate, with about 1000 full names and spellings of the US.
  The US birth counts of the SSA, which the [given-name dictionary](given-name-sources.md) already uses, determine the order of the full names and the spellings.
  They show how common a full name is, but not how likely someone using a particular short form is to have that full name.
  They do not determine the order of short forms, because they count the names registered at birth: since 1940, `Bobby` has about 237,000 births, `Bob` 52,000, and `Rob` 8,000.

The cost is that the authors maintain the list by hand, and that its coverage and the order of short forms rest on their judgment.

## Alternatives

- [carltonnorthern/nicknames](https://github.com/carltonnorthern/nicknames/tree/ed160b3af2d17e1af8ebd570f10a10e4dade4ff4) (Apache-2.0) has about 2800 directed pairs.
  But its README says that it was mined from a genealogy page, which reserves all rights, and it has wrong and archaic pairs, such as `Fred` for `Bill`, `Ian` for `John`, and `Dobbin` for `Robert`.
- [onyxrev/common_nickname_csv](https://github.com/onyxrev/common_nickname_csv/tree/b28d65b89d92c24b6c89bd0efc035b3d77fc1f39) is released as public domain, but does not say where its data comes from.
- The appendix of English given names in Wiktionary is licensed under CC BY-SA, which requires attribution and the same license for adapted data, and has doubtful pairs, such as `Ryan` for `Brian`.
- Wikidata (CC0) relates `Bill` to `Will`, `Guglielmo`, and `Vilmos` with the same undirected property, "said to be the same as", so it tells neither short forms from full names nor English names from others.

Revisit the choice when a source of directed pairs with a known origin under a permissive license appears.
