// Measures the accuracy and coverage of the parser of each locale on real names of people from Wikidata, which the dictionaries are not generated from.
//
// Usage: bun scripts/evaluate.ts [--refresh]
//
// Evaluates each locale of `scripts/locales/` by its snapshot `people.csv` and its setup `evaluation.ts`.
// `--refresh` queries Wikidata again with `people.rq` and rewrites the snapshots; without it, the evaluation is reproducible from the committed snapshots.

import { readdir, writeFile } from "node:fs/promises"
import { join } from "node:path"

import { createParser, type Locale } from "../src/index"

import {
  evaluatedParts,
  type EvaluationSetup,
  type FormScore,
  readSamples,
  scoreForm,
} from "./lib/evaluation"
import { queryWikidata, toEntityId } from "./lib/wikidata"

const localesDir = join(import.meta.dir, "locales")
const srcLocalesDir = join(import.meta.dir, "../src/locales")
const sexes: Record<string, "male" | "female"> = {
  Q6581097: "male",
  Q6581072: "female",
}

const partLabels = {
  givenName: "given name",
  familyName: "family name",
  patronymic: "patronymic",
}

for (const locale of (await readdir(localesDir)).sort()) {
  const dir = join(localesDir, locale)
  const { evaluation } = (await import(join(dir, "evaluation.ts"))) as {
    evaluation: EvaluationSetup
  }
  // The module of a locale exports it by its name, such as `ru`.
  const { [locale]: parserLocale } = (await import(
    join(srcLocalesDir, locale, "locale.ts")
  )) as Record<string, Locale>
  const { parseName } = createParser([parserLocale!])
  if (process.argv.includes("--refresh")) {
    await refresh(dir, evaluation)
  }
  const samples = await readSamples(dir)
  for (const [form, write] of Object.entries(evaluation.forms)) {
    const cases = samples.map(write).filter(evaluationCase => evaluationCase !== null)
    report(`${locale}, ${form}`, scoreForm(cases, parseName))
  }
}

/** Queries Wikidata and writes a snapshot of the people whose label starts with their given name and contains their family name as a separate word. */
async function refresh(dir: string, evaluation: EvaluationSetup) {
  const seen = new Set<string>()
  const lines = ["name,givenName,familyName,gender"]
  const result = await queryWikidata(join(dir, "people.rq"), [
    "person",
    "label",
    "given",
    "family",
    "sex",
  ])
  for (const [person, label, given, family, sex] of result) {
    const gender = sexes[toEntityId(sex!)]
    if (!gender || seen.has(person!)) continue
    seen.add(person!)
    if (!/^[\p{L}\p{M}' .-]+$/u.test(label!)) continue
    const words = label!.split(" ")
    // The family name is the last matching word, so that `Александрович` is not taken for `Александров`.
    const familyName = words.findLast(
      (word, index) => index > 0 && evaluation.isFamilyName(word, family!),
    )
    const givenName = words[0]
    if (!familyName || !given!.split(" / ").includes(givenName!)) continue
    lines.push([label, givenName, familyName, gender].join(","))
  }
  if (lines.length === 1) throw new Error(`Wikidata returned no usable samples for ${dir}`)
  await writeFile(join(dir, "people.csv"), lines.join("\n") + "\n")
}

/**
 * Prints the coverage and precision of each evaluated part of a name and of the gender, overall and by confidence.
 *
 * Omits a part that no name has and that the parser never found.
 */
function report(title: string, score: FormScore) {
  console.log(`${title}: ${score.cases} names`)
  for (const part of evaluatedParts) {
    const { expected, foundExpected, found, correct } = score.parts[part]
    if (!expected && !found) continue
    console.log(
      `  ${partLabels[part]}: found in ${formatShare(foundExpected, expected)} of ${expected} names with one, correct in ${formatShare(correct, found)} of ${found} found`,
    )
  }
  for (const [label, { found, correct }] of [
    ["gender", score.gender.any],
    ["  high confidence", score.gender.high],
    ["  medium confidence", score.gender.medium],
  ] as const) {
    console.log(
      `  ${label}: found in ${formatShare(found, score.cases)}, correct in ${formatShare(correct, found)} of found`,
    )
  }
  console.log(`  nothing found: ${formatShare(score.empty, score.cases)}`)
}

/** Formats a share as a percentage, or as `-` when the total is zero. */
function formatShare(part: number, total: number): string {
  return total ? `${((100 * part) / total).toFixed(1)}%` : "-"
}
