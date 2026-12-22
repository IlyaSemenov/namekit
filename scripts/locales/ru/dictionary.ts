import { readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"

import { toRussianKey } from "../../../src/locales/ru/rules"
import { addName, type DictionarySource, type GenderCode } from "../../lib/dictionary"
import { queryWikidata, toEntityId } from "../../lib/wikidata"

import { loadRussianFrequencies } from "./frequencies"

const snapshotFile = join(import.meta.dir, "given-names.csv")

const wikidataClasses: Record<string, GenderCode> = {
  Q12308941: "m",
  Q11879590: "f",
  Q3409032: "u",
}

/** Cyrillic given names of Wikidata, read from the committed snapshot of the query `given-names.rq`. */
export const dictionary: DictionarySource = {
  description: "Wikidata (CC0)",
  toKey: toRussianKey,
  async loadNames({ refresh }) {
    if (refresh) await refreshSnapshot()
    const text = await readFile(snapshotFile, "utf8")
    const names = new Map<string, GenderCode>()
    for (const line of text.trim().split("\n").slice(1)) {
      const [name, gender] = line.split(",") as [string, GenderCode]
      addName(names, toRussianKey(name), gender)
    }
    return names
  },
  loadFrequencies: loadRussianFrequencies,
}

/** Queries Wikidata and writes the snapshot of names and genders, sorted for stable diffs. */
async function refreshSnapshot() {
  const rows = new Set<string>()
  const result = await queryWikidata(join(import.meta.dir, "given-names.rq"), [
    "item",
    "class",
    "name",
    "lang",
  ])
  for (const [, classUri, name] of result) {
    const gender = wikidataClasses[toEntityId(classUri!)]
    if (!gender) throw new Error(`Unexpected Wikidata class: ${classUri}`)
    rows.add(`${name},${gender}`)
  }
  await writeFile(snapshotFile, ["name,gender", ...[...rows].sort()].join("\n") + "\n")
}
