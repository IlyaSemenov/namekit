import { existsSync } from "node:fs"
import { readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"

import { toRussianKey } from "../../../src/locales/ru/rules"
import { queryWikidata } from "../../lib/wikidata"

const snapshotFile = join(import.meta.dir, "name-frequencies.csv")
// A query with more of the most common names can exceed the time limit of the query service.
const namesPerQuery = 4
// The query service limits the queries that one client runs at a time.
const parallelQueries = 3

/**
 * Returns the number of people with Russian citizenship in Wikidata by the key of each given name.
 *
 * Reads the numbers from the committed snapshot, and queries Wikidata for the names that it lacks, or for all names with `refresh`.
 * Then writes the snapshot anew with exactly the given names.
 */
export async function loadRussianFrequencies(
  names: readonly string[],
  { refresh }: { refresh: boolean },
): Promise<Map<string, number>> {
  const known = refresh ? new Map<string, number>() : await readSnapshot()
  const missing = names.filter(name => !known.has(name))
  const current = new Map([...known, ...(await queryFrequencies(missing))])
  const rows = [...new Set(names)].sort().map(name => [name, current.get(name)!] as const)
  if (missing.length || rows.length !== known.size) {
    const lines = ["name,people", ...rows.map(row => row.join(","))]
    await writeFile(snapshotFile, lines.join("\n") + "\n")
  }
  return new Map(rows.map(([name, people]) => [toRussianKey(name), people]))
}

/** Reads the snapshot as the number of people by name, empty when the file does not exist yet. */
async function readSnapshot(): Promise<Map<string, number>> {
  if (!existsSync(snapshotFile)) return new Map()
  const lines = (await readFile(snapshotFile, "utf8")).trim().split("\n").slice(1)
  return new Map(
    lines.map(line => {
      const [name, people] = line.split(",") as [string, string]
      return [name, Number(people)]
    }),
  )
}

/** Queries Wikidata for the number of people with each name; a name that Wikidata lacks gets 0. */
async function queryFrequencies(names: readonly string[]): Promise<Map<string, number>> {
  // The query returns no row for a name without people.
  const frequencies = new Map(names.map(name => [name, 0]))
  const batches: string[][] = []
  for (let i = 0; i < names.length; i += namesPerQuery) {
    batches.push(names.slice(i, i + namesPerQuery))
  }
  // The workers share the iterator, so each batch goes to the first free one.
  const queue = batches.values()
  const runWorker = async () => {
    for (const batch of queue) {
      const rows = await queryWikidata(
        join(import.meta.dir, "name-frequencies.rq"),
        ["name", "people"],
        { values: { NAMES: batch.flatMap(toQueryTuples).join(" ") }, allowEmpty: true },
      )
      for (const [name, people] of rows) frequencies.set(name!, Number(people))
    }
  }
  await Promise.all(Array.from({ length: parallelQueries }, runWorker))
  return frequencies
}

/**
 * Returns the tuples of `name-frequencies.rq` for a name, one for each way to write its label:
 *
 * - with `ё` spelled as `е`, as Wikidata often does;
 * - in Russian or in `mul`, the language code of labels for all languages, which many items of common names have instead of a Russian label.
 */
function toQueryTuples(name: string): string[] {
  const pattern = `(^| )${name.replaceAll("ё", "[её]")}( |$)`
  const labels = [...new Set([name, name.replaceAll("ё", "е")])]
  return labels.flatMap(label =>
    ["ru", "mul"].map(language => `("${name}" "${label}"@${language} "${pattern}")`),
  )
}
