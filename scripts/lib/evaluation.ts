import { readFile } from "node:fs/promises"
import { join } from "node:path"

import type { Gender, GenderConfidence, ParsedName } from "../../src/index"

/** How to evaluate the names of a locale, which `scripts/locales/<locale>/evaluation.ts` exports as `evaluation`. */
export interface EvaluationSetup {
  /** Returns whether a word of a person's label is the family name whose Wikidata item has the given label. */
  isFamilyName(word: string, familyLabel: string): boolean
  /** The forms in which the names of the locale are written, each building the case of a sample in its form, or returning `null` when the sample cannot be written in it. */
  forms: Record<string, (sample: Sample) => EvaluationCase | null>
}

/** A name to parse and the parts that the parser should find in it, `null` for a part that the name does not contain. */
export interface EvaluationCase {
  name: string
  givenName: string | null
  familyName: string | null
  patronymic: string | null
  gender: Gender
}

/** A person in the evaluation samples: the name as written in Wikidata and its expected parts. */
export interface Sample {
  name: string
  givenName: string
  familyName: string
  gender: Gender
}

/** Reads the committed evaluation samples `people.csv` of a directory of `scripts/locales/`. */
export async function readSamples(dir: string): Promise<Sample[]> {
  const text = await readFile(join(dir, "people.csv"), "utf8")
  return text
    .trim()
    .split("\n")
    .slice(1)
    .map(line => {
      const [name, givenName, familyName, gender] = line.split(",")
      return { name, givenName, familyName, gender } as Sample
    })
}

/** The parts of a name that the evaluation compares with the expected ones. */
export const evaluatedParts = ["givenName", "familyName", "patronymic"] as const

/** The counts of one part of a name over the cases of a form. */
interface PartScore {
  /** The cases whose name has the part. */
  expected: number
  /** The cases whose name has the part and in which the parser found one, right or wrong. */
  foundExpected: number
  /** The cases in which the parser found the part, including names without it. */
  found: number
  /** The cases in which the parser found the expected part. */
  correct: number
}

/** The counts of the gender, which every case expects. */
interface GenderScore {
  /** The cases in which the parser found a gender. */
  found: number
  /** The cases in which the parser found the expected gender. */
  correct: number
}

/** The evaluation counts of one form. */
export interface FormScore {
  cases: number
  parts: Record<(typeof evaluatedParts)[number], PartScore>
  /** The gender counts, overall and by confidence. */
  gender: Record<"any" | GenderConfidence, GenderScore>
  /** The cases in which the parser found no part and no gender. */
  empty: number
}

/** Parses the cases of a form and counts the parts that the parser found and the parts that are correct. */
export function scoreForm(
  cases: readonly EvaluationCase[],
  parseName: (input: string) => ParsedName,
): FormScore {
  const score: FormScore = {
    cases: cases.length,
    parts: {
      givenName: { expected: 0, foundExpected: 0, found: 0, correct: 0 },
      familyName: { expected: 0, foundExpected: 0, found: 0, correct: 0 },
      patronymic: { expected: 0, foundExpected: 0, found: 0, correct: 0 },
    },
    gender: {
      any: { found: 0, correct: 0 },
      high: { found: 0, correct: 0 },
      medium: { found: 0, correct: 0 },
    },
    empty: 0,
  }
  for (const evaluationCase of cases) {
    const parsed = parseName(evaluationCase.name)
    for (const part of evaluatedParts) {
      const partScore = score.parts[part]
      const found = parsed[part] !== null
      if (evaluationCase[part] !== null) {
        partScore.expected++
        if (found) partScore.foundExpected++
      }
      if (found) partScore.found++
      if (found && parsed[part] === evaluationCase[part]) partScore.correct++
    }
    if (parsed.genderConfidence !== null) {
      const correct = parsed.gender === evaluationCase.gender
      for (const genderScore of [score.gender.any, score.gender[parsed.genderConfidence]]) {
        genderScore.found++
        if (correct) genderScore.correct++
      }
    }
    if (evaluatedParts.every(part => parsed[part] === null) && parsed.gender === null) {
      score.empty++
    }
  }
  return score
}
