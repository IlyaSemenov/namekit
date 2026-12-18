// Measures how long a parser of the bundled locales takes to parse the names of the evaluation samples, and prints a Markdown table with the median time for a full pass over the samples of each locale divided by the number of names.
// Usage: node bench/run.ts

import { readdir } from "node:fs/promises"
import { join } from "node:path"

import { do_not_optimize, measure } from "mitata"
import { createParser } from "namekit"
import { en, ru } from "namekit/locales"

import { readSamples } from "../scripts/lib/evaluation.ts"

const localesDir = join(import.meta.dirname, "../scripts/locales")
const { parseName } = createParser([ru, en])

console.log("| Samples | Names | Time per name | Names per second |")
console.log("| --- | --: | --: | --: |")
for (const locale of (await readdir(localesDir)).sort()) {
  const names = (await readSamples(join(localesDir, locale))).map(sample => sample.name)
  const stats = await measure(() => {
    for (const name of names) do_not_optimize(parseName(name))
  })
  const nanoseconds = stats.p50 / names.length
  console.log(
    `| ${locale} | ${names.length} | ${(nanoseconds / 1000).toFixed(2)} µs | ${Math.round(1e6 / nanoseconds)}k |`,
  )
}
