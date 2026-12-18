# Explicit locales

A consumer creates a parser with the locales of its users, `createParser([en, ru])`, and the package exports no ready-made `parseName` with a default set of locales.

The set of locales decides both the results and the bundle size.
An English locale adds about 12 kB gzipped to a project whose users all have Russian names.
A future Latin-script locale, such as Romanian, where `Carol` is male, would make namekit return no gender instead of the female one for `Carol` in projects that did not ask for it.
A default set would make this choice for every consumer and hide it from the code of the project, and adding a locale to it would change the results of existing projects.

The alternative, ready-made functions with an opinionated set of locales, saves a consumer one line of setup and an import of the locales.

`createParser` takes the locales as its first argument, rather than in an options object, because they are required; options that a parser may need later, such as a preferred locale for [locales of the same script](../../../backlog/same-script-locales.md), can follow as a second argument.
