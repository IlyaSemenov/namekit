# Benchmarks

`bench/run.ts` measures how long a parser of `en` and `ru` takes to parse the names of the evaluation samples, `scripts/locales/<locale>/people.csv`, with [mitata](https://github.com/evanwashere/mitata).

Run the benchmark on the built package in Node.js:

```sh
bun run bench
```

For the samples of each locale, it prints the median time for a full pass divided by the number of names, and the names per second at that time.
This tracks the throughput rather than the time of a single slow name.

Run `bun bench/run.ts` for Bun; Bun resolves `namekit` to the sources by the paths of `bench/tsconfig.json`, so it needs no build.

Close other heavy processes while measuring: the results of a busy machine vary by tens of percent.
Compare results only when they come from the same machine, runtime, and samples.
When the [last results](#last-results) come from another machine, measure the code before and after a change on yours.

## Last results

Node.js 26.14 on Apple M3 Pro:

- `en`, 2023 names: 1.8 µs per name, about 560k names per second.
- `ru`, 1485 names: 4.0 µs per name, about 250k names per second.
