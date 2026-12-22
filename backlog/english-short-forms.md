# English short forms in the parser

The English dictionary has the 4000 names most frequent at birth, so it lacks short forms that people rarely get at birth, such as `Jen`, `Zach`, `Nate`, and `Geoff`: `Jen Smith` returns no parts.
`enVariants` knows about 180 names that the dictionary lacks, most of them short forms.

- The curated given names could add the common ones, with a gender where all their full names have the same one.
- Open question: which of them are also common family names or words, such as `Rich`, `Art`, or `Chip`, and whether they would worsen the parsing of other names.
