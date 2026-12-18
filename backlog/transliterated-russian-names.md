# Transliterated Russian names

Russian names in Latin script, such as `Ilya Semenov` or `Anna Ivanova`, are read as English: the family name forms `-ov` and `-ova` give no evidence, and the English dictionary lacks many Russian given names.

- A locale for Latin-script Russian names could recognize transliterated family name forms and patronymics, and given names by transliterating the Russian dictionary at build time.
- Its evidence would meet the English evidence for the same words: the English dictionary marks names such as `Nikita` as common for both genders, and the parser keeps a gender only when the locales of a script agree, so the word `Nikita` would give no gender, and only other parts of the name, such as `Ivanov`, could.
