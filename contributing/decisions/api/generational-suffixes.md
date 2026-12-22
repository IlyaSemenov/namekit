# Generational suffixes

English names can end with a suffix such as `Jr.` or `III`, and the same name is written in several ways: `John Smith Jr.`, `John Smith, Jr.`, `Smith, John, Jr.`, and `Smith Jr., John`.
Read as an ordinary word, the suffix takes the place of the family name.

A locale lists its suffixes in `Locale.suffixes`, and the parser takes a suffix off the name before it matches the patterns and returns it as `ParsedName.suffix`.

```ts
defineLocale({ patterns: ["G", "GF", "F,G"], suffixes: ["jr", "iii"], ... })
```

The suffix gives no evidence for the other parts or the gender: it follows the names it belongs to without telling which of them is the family name.

## Alternatives

- A role in the patterns, such as `GFS`, would let a locale say exactly where a suffix may stand.
  But each pattern would need a copy for every place of the suffix and its commas, such as `GFS`, `GF,S`, `F,GS`, `F,G,S`, and `FS,G` for `GF` and `F,G`, and a pattern could then have two commas.
- A key of `WordEvidence` returned from `analyzeWord` would let a locale recognize suffixes by a rule rather than a list.
  But the parser has to know the suffix before it rejects abbreviations with a period and extra commas, which only a suffix may have, while `analyzeWord` gets the words of a name that passed these checks.
  Suffixes are few enough to list.
- Skipping the suffix without returning it, as the parser skips initials, would need no field in the result, but a consumer that writes a name again from its parts, such as family name first, would silently lose it.

Revisit the choice when a language needs a suffix that is also a common name at the end of a name, such as the Portuguese `Neto`, which only the other words of the name can tell from a family name.
