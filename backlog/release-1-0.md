# Release 1.0

Release 1.0 once the locale API has proven itself in practice.
Its most likely points of change are `defineLocale`, `Locale`, `WordEvidence`, and the pattern syntax.

Conditions:

- namekit has been used in a real application.
- A third locale shares a script with an existing locale, such as Italian with English.
  See [locales of the same script](same-script-locales.md) and [more languages](more-languages.md).

To release it, add a `major` changeset and remove the rule for breaking changes before 1.0 from `.changeset/README.md`.
