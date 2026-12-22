# Russian given-name coverage

The Russian dictionary has about 1780 names from Wikidata and a curated list, which adds common names that the Wikidata snapshot lacks, such as `Арина`, `Мия`, or `Тамерлан`.
It still lacks many names of Central Asia and the Caucasus, such as `Эльчин` or `Айсель`, rarer names, and rarer diminutives.
A missing name gives no evidence of a given name, so a name with a family name form, such as `Эльчин`, is read as a family name.
Next to another family name form, as in `Эльчин Алиев`, the name order becomes ambiguous.

Ways to extend it, with the results of the first checks:

- Given names with a Russian label but no Cyrillic native label.
  For the male and female classes, the Wikidata query service timed out even when querying all given names with a Russian label, without filtering by native label.
  Paging or a different query may avoid the timeout.
  Many of these names are transliterated foreign names, such as `Скотт` or `Джексон`, and many of them are family names too, which makes [words that are given and family names](words-that-are-given-and-family-names.md) more frequent.
- Given names with an article in the Russian Wikipedia: about 720 names that the dictionary, including the curated list, lacks.
  Before the curated list added common full names, such as `Арина`, this query had only about a third of them.
- Frequencies of given names under a permissive license, see [given-name sources](../contributing/decisions/data/given-name-sources.md).
