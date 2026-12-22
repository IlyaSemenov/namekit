# Name variant sources

Name variants need directed relations between full names and short forms, without equivalents in other languages, under terms that allow shipping them inside an MIT package.

## Chosen sources

The namekit authors curate the list of each language by hand, so its coverage and the order of short forms rest on their judgment.
Public data determines the order of the full names and the spellings.
It shows how common a full name is, but not how likely someone using a particular short form is to have that full name.

### English

The list has about 1000 full names and spellings of the US, ordered by the US birth counts of the SSA, which the [given-name dictionary](given-name-sources.md) already uses.

The birth counts do not determine the order of short forms, because they count the names registered at birth: since 1940, `Bobby` has about 237,000 births, `Bob` 52,000, and `Rob` 8,000.

### Russian

The list has about 250 full names and spellings, ordered by the number of citizens of Russia with each given name in Wikidata (CC0).

Wikidata has notable people only, so its order was compared with that of the residents of the Moscow region born in 1940–2007 from [meule/names](https://github.com/meule/names/tree/b687aafb72f14a1c9a9b62bf63586545339a9433):

- The rank correlation over the list is 0.94.
- Of 224 pairs of names with a common short form, 22 are in the wrong order or tied.
- The largest error is `Владислав` before `Вячеслав`; most others are of names with few people in Wikidata.

## Alternatives

### Pairs of names

- [carltonnorthern/nicknames](https://github.com/carltonnorthern/nicknames/tree/ed160b3af2d17e1af8ebd570f10a10e4dade4ff4) (Apache-2.0) has about 2800 directed pairs.
  But its README says that it was mined from a genealogy page, which reserves all rights, and it has wrong and archaic pairs, such as `Fred` for `Bill`, `Ian` for `John`, and `Dobbin` for `Robert`.
- [onyxrev/common_nickname_csv](https://github.com/onyxrev/common_nickname_csv/tree/b28d65b89d92c24b6c89bd0efc035b3d77fc1f39) is released as public domain, but does not say where its data comes from.
- The appendix of English given names in Wiktionary is licensed under CC BY-SA, which requires attribution and the same license for adapted data, and has doubtful pairs, such as `Ryan` for `Brian`.
- Wikidata (CC0) relates `Bill` to `Will`, `Guglielmo`, and `Vilmos` with the same undirected property, "said to be the same as", so it tells neither short forms from full names nor English names from others.

Revisit the choice when a source of directed pairs with a known origin under a permissive license appears.

### Order of Russian full names

- [Word counts of the Russian Wikipedia](https://github.com/IlyaSemenov/wikipedia-word-frequency/tree/d11c4fab211156e96ab5943850dd6f98604707fb) count mentions, also of historical people, and mix a name with other words of the same form: the nominative `Александра` is also the genitive of `Александр`.
  With the instrumental, which tells such names apart, the same comparison gives a correlation of 0.72, and 47 pairs in the wrong order or tied.
- meule/names counts the names of 21 million residents, but has no license, and does not say how the databases it was aggregated from were obtained.
- The Moscow open data portal has the names of newborns since 2015 only, not those of adults.
