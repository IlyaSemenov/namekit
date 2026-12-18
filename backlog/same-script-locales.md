# Locales of the same script

Locales of the same script share their evidence and compete with their patterns, so one can override another:

- `Andrea` is male in Italian and female in English, so the English dictionary treats it as unisex.
- With a locale that reads `-dan` as a patronymic, `Michael Jordan` is read as a given name and a patronymic rather than as an English given name and family name.

Ideas:

- An option, such as `parseName("Andrea Rossi", { locale: "it" })` or a preferred locale of `createParser`, could prefer the evidence and patterns of one locale.
- A pattern of a locale could weigh only the evidence of its own locale for words of its script, keeping the shared evidence for words of other scripts, such as in `Mary Петрова`.
