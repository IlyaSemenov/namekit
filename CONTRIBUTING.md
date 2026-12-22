# Contributing to namekit

This guide covers working on the package; [README.md](README.md) covers using it.

## Setup

Install the tools of `mise.toml` with [mise](https://mise.jdx.dev), then the dependencies:

```sh
mise install
bun install
```

Run a script below with `bun run <script>`.

## Scripts

- `test`: runs the tests.
- `types`: type-checks the sources, the tests, and the benchmarks.
- `lint`: lints and formats the code, fixing what it can.
- `build`: builds the package into `dist/`.
- `test:package`: builds the package and tests it as a consumer installs it.
- `dictionaries`: regenerates the given-name dictionaries and the name variants, as [Dictionaries](contributing/development/dictionaries.md) describes.
- `evaluate`: measures the accuracy of the parser on real names.
- `bench`: builds the package and measures the speed of the parser, as [Benchmarks](contributing/development/benchmarks.md) describes.

## Documentation

- [Agent instructions](AGENTS.md): rules for code, documentation, and checks that every change follows.
- [Architecture](contributing/architecture.md): how the parser weighs evidence, how locales plug in, and what keeps the bundle small.
- Conventions:
  - [Documentation](contributing/conventions/documentation.md): where to record knowledge, and how to write each kind of document.
  - [User documentation](contributing/conventions/documentation/user-documentation.md): how to write the package documentation for its users.
  - [Testing](contributing/conventions/testing.md): where to place tests and how to write them.
  - [Supported versions](contributing/conventions/supported-versions.md): how to change the supported versions of TypeScript and the runtimes.
- Development:
  - [Dictionaries](contributing/development/dictionaries.md): how to regenerate, curate, and evaluate the given-name dictionaries, and how to curate name variants.
  - [Benchmarks](contributing/development/benchmarks.md): how to measure the speed of the parser.
- [Decisions](contributing/decisions.md): trade-offs between designs, to weigh before proposing another design.
- [Backlog](backlog.md): work to do, ideas, and questions to research.
- [Changesets](.changeset/README.md): how to describe a user-visible change for its release.
