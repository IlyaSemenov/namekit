import type { Gender, Locale, WordEvidence } from "./locale"
import { normalizeHyphens, type Token, tokenizeName } from "./tokenize"

/**
 * How much evidence supports an inferred gender.
 *
 * - `high`: two or more parts of the name imply the gender, such as a given name and a family name, and none contradicts it.
 * - `medium`: a single part implies the gender, and none contradicts it.
 */
export type GenderConfidence = "high" | "medium"

/** The parts of a personal name and its inferred grammatical gender. */
export interface ParsedName {
  /** The given name as written, such as `Анна`; `null` when unknown or written as an initial. */
  givenName: string | null
  /** The family name as written; `null` when unknown. */
  familyName: string | null
  /** The middle names as written, separated by a space; `null` when absent, unknown, or written as initials. */
  middleName: string | null
  /** The patronymic as written; `null` when absent, unknown, or written as an initial. */
  patronymic: string | null
  /** The generational suffix as written, such as `Jr.` or `III`; `null` when absent or when nothing else is recognized in the name. */
  suffix: string | null
  /** The grammatical gender the name implies; `null` when the name does not imply one or its parts contradict each other. */
  gender: Gender | null
  /** How much evidence supports `gender`; `null` when `gender` is `null`. */
  genderConfidence: GenderConfidence | null
}

/** Functions that parse names with a fixed set of locales; they do not depend on `this`, so they can be destructured. */
export interface Parser {
  /** Parses a free-form personal name into its parts and infers its grammatical gender. */
  parseName(input: string): ParsedName
  /** Returns the given name of a free-form personal name, or `null` when it cannot be determined reliably. */
  getGivenName(input: string): string | null
  /** Returns the grammatical gender of a free-form personal name, or `null` when it cannot be determined reliably. */
  guessGender(input: string): Gender | null
}

/**
 * Creates a parser that recognizes the names of the given locales.
 *
 * @example
 * const { parseName } = createParser([en, ru])
 *
 * parseName("Петрова Анна Сергеевна")
 * // { givenName: "Анна", familyName: "Петрова", middleName: null, patronymic: "Сергеевна", suffix: null, gender: "female", genderConfidence: "high" }
 */
export function createParser(locales: readonly Locale[]): Parser {
  return {
    parseName: input => parseNameWith(locales, input),
    getGivenName: input => parseNameWith(locales, input).givenName,
    guessGender: input => parseNameWith(locales, input).gender,
  }
}

// Evidence weights of a role assignment.
// A known name, such as a dictionary given name, outweighs the form of a word, which many names share, so that a single `Галина` is a given name although `-ина` also forms family names.
// A contradiction between words costs as much as a known name, so that a reading whose words contradict each other needs more evidence than a consistent one to win.
const KNOWN_NAME_SCORE = 3
const NAME_FORM_SCORE = 2
const INITIAL_SCORE = 1
const CONFLICT_PENALTY = 3

/** Returns a result without parts, a new object for each call, so that a caller that changes a result affects no other. */
function createEmptyResult(): ParsedName {
  return {
    givenName: null,
    familyName: null,
    middleName: null,
    patronymic: null,
    suffix: null,
    gender: null,
    genderConfidence: null,
  }
}

/** One reading of a name: the role of each token and what the evidence says about it. */
interface Assignment {
  score: number
  givenName: string | null
  familyName: string | null
  middleName: string | null
  patronymic: string | null
  /** The genders implied by the parts of the name. */
  genders: Gender[]
  /**
   * Whether a word fills a role whose hyphenated parts imply different genders, which leaves the name without gender.
   *
   * Unlike a contradiction between words, it costs no score: a penalty would move the word to a role without evidence, such as `Петров-Иванова И.` read as a given name.
   */
  hasContradictedWord: boolean
}

/**
 * Parses a name with the given locales.
 *
 * Takes off the generational suffix, which gives no evidence, so that the patterns describe names without one.
 * Tries every pattern of every locale whose script occurs in the input and scores each reading by the evidence for the role of each word.
 * Of the readings with a positive score, it drops those that put a word with only the form of a patronymic in another role while another reading takes it for a patronymic, and keeps the best-scored of the others.
 * A field is filled only when all of the best readings agree on it, so an ambiguous name order leaves the given and family names unknown while a gender they share is still returned.
 */
export function parseNameWith(locales: readonly Locale[], input: string): ParsedName {
  const name = tokenizeName(input, chunk => isGenerationalSuffix(locales, chunk))
  if (!name) return createEmptyResult()
  const { tokens, comma, suffix } = name
  const evidence = tokens.map(token => (token.initial ? {} : analyzeWord(locales, token.text)))

  const candidates: { assignment: Assignment; patronymicIndex: number }[] = []
  for (const locale of locales) {
    if (!tokens.some(token => isWordOfScript(token.text, locale.script))) {
      continue
    }
    for (const pattern of locale.patterns) {
      const roles = pattern.replace(",", "")
      const patternComma = pattern.includes(",") ? pattern.indexOf(",") : null
      if (roles.length !== tokens.length || patternComma !== comma) continue
      const assignment = assignRoles(tokens, evidence, roles)
      if (assignment && assignment.score > 0) {
        candidates.push({ assignment, patronymicIndex: roles.indexOf("P") })
      }
    }
  }

  // A word that has only the form of a patronymic is not read in another role when some reading takes it for a patronymic.
  // So a patronymic that contradicts the given name, as in `Иван Сергеевна`, is not read as an unknown family name.
  const patronymicIndexes: number[] = []
  for (const { patronymicIndex } of candidates) {
    if (
      patronymicIndex >= 0 &&
      isPatronymicOnly(evidence[patronymicIndex]!) &&
      !patronymicIndexes.includes(patronymicIndex)
    ) {
      patronymicIndexes.push(patronymicIndex)
    }
  }
  let best: Assignment[] = []
  for (const { assignment, patronymicIndex } of candidates) {
    if (patronymicIndexes.some(index => index !== patronymicIndex)) continue
    if (!best.length || assignment.score > best[0]!.score) {
      best = [assignment]
    } else if (assignment.score === best[0]!.score) {
      best.push(assignment)
    }
  }
  if (!best.length) return createEmptyResult()

  const genderSets = best.map(assignment => assignment.genders)
  const gender = agree(
    best.map(assignment =>
      assignment.hasContradictedWord ? null : getConsistentGender(assignment.genders),
    ),
  )
  const result: ParsedName = {
    givenName: agree(best.map(assignment => assignment.givenName)),
    familyName: agree(best.map(assignment => assignment.familyName)),
    middleName: agree(best.map(assignment => assignment.middleName)),
    patronymic: agree(best.map(assignment => assignment.patronymic)),
    suffix: null,
    gender,
    genderConfidence: gender
      ? Math.min(...genderSets.map(genders => genders.length)) >= 2
        ? "high"
        : "medium"
      : null,
  }
  // The best readings may have only initials or agree on nothing, as in `J. III`, and a suffix alone says nothing about the name.
  if (suffix !== null && Object.values(result).some(value => value !== null)) {
    result.suffix = suffix
  }
  return result
}

/**
 * Returns whether any locale lists the text, in any case and with or without a period at the end, as a generational suffix.
 *
 * The script of the name does not matter, so that the English `III` is also a suffix in `Иван Петров III`.
 */
function isGenerationalSuffix(locales: readonly Locale[], text: string): boolean {
  const key = (text.endsWith(".") ? text.slice(0, -1) : text).toLowerCase()
  return locales.some(locale => locale.suffixes?.includes(key))
}

/**
 * Scores a reading of the tokens with the given roles.
 *
 * Returns `null` when a token cannot fill its role: a patronymic needs patronymic evidence or an initial, and a family name cannot be an initial.
 * A given name without dictionary evidence is accepted without score, so that `Джулия Петрова` is read by its family name.
 */
function assignRoles(
  tokens: readonly Token[],
  evidence: readonly WordAnalysis[],
  roles: string,
): Assignment | null {
  const assignment: Assignment = {
    score: 0,
    givenName: null,
    familyName: null,
    middleName: null,
    patronymic: null,
    genders: [],
    hasContradictedWord: false,
  }
  const middleNames: string[] = []
  let hasKnownGivenName = false
  let knownParts = 0
  for (const [index, token] of tokens.entries()) {
    const role = roles[index]
    if (token.initial) {
      // An initial confirms the structure of the name but is not a usable name part.
      if (role === "F") return null
      assignment.score += INITIAL_SCORE
      continue
    }
    const { given, family, patronymic, known, contradicted } = evidence[index]!
    if (role === "G") {
      assignment.givenName = token.text
      if (given !== undefined) {
        hasKnownGivenName = true
        assignment.score += KNOWN_NAME_SCORE
        if (given) assignment.genders.push(given)
        if (contradicted?.includes("given")) assignment.hasContradictedWord = true
      }
    } else if (role === "F") {
      assignment.familyName = token.text
      if (family !== undefined) {
        assignment.score += NAME_FORM_SCORE
        if (known?.includes("family")) knownParts++
        if (family) assignment.genders.push(family)
        if (contradicted?.includes("family")) assignment.hasContradictedWord = true
      }
    } else if (role === "P") {
      if (!patronymic) return null
      assignment.patronymic = token.text
      assignment.score += NAME_FORM_SCORE
      if (known?.includes("patronymic")) knownParts++
      assignment.genders.push(patronymic)
    } else {
      middleNames.push(token.text)
    }
  }
  if (middleNames.length) {
    assignment.middleName = middleNames.join(" ")
  }
  // A known family name or patronymic weighs as a known name only next to a known given name: an initial or an unknown given name, which may be of either gender, leaves `А. Семенович` and `Айсель Павлович` ambiguous.
  if (hasKnownGivenName) assignment.score += knownParts * (KNOWN_NAME_SCORE - NAME_FORM_SCORE)
  if (assignment.genders.length && !getConsistentGender(assignment.genders)) {
    assignment.score -= CONFLICT_PENALTY
  }
  return assignment
}

/** The evidence of a word, with the roles whose parts imply different genders, such as the family name `Петров-Иванова`. */
interface WordAnalysis extends WordEvidence {
  contradicted?: ("given" | "family")[]
}

/**
 * Collects the evidence of all locales of the word's script.
 *
 * A hyphenated word gets the evidence of a given name from its parts when it has none of its own and every part is a given name, such as `Анна-Мария`, and the evidence of a family name when it or its last part has such evidence, such as `Петров-Водкин`.
 * Either role takes the gender that the word and its parts share, and is contradicted when they imply different genders, such as `Анна-Иван` or `Петров-Иванова`.
 * A given name that the locale knows whole keeps its own gender, such as `Eli-Anna`, which the English locale reads as `Elianna`.
 */
function analyzeWord(locales: readonly Locale[], text: string): WordAnalysis {
  const word = normalizeHyphens(text)
  const evidence: WordAnalysis = analyzeWhole(locales, word)
  const parts = word.split("-")
  if (parts.length === 1) return evidence
  const partEvidence = parts.map(part => analyzeWhole(locales, part))
  if (evidence.given === undefined && partEvidence.every(part => part.given !== undefined)) {
    setRoleGender(
      evidence,
      "given",
      partEvidence.map(part => part.given),
    )
  }
  if (evidence.family !== undefined || partEvidence.at(-1)!.family !== undefined) {
    // The parts of a family name agree in gender, as in `Петрова-Водкина`, so a part of the other gender contradicts the ending of the whole.
    setRoleGender(evidence, "family", [evidence.family, ...partEvidence.map(part => part.family)])
  }
  return evidence
}

/** Sets the gender of a role of a hyphenated word to the gender that the given genders share, marking the role contradicted when they imply different genders. */
function setRoleGender(
  evidence: WordAnalysis,
  role: "given" | "family",
  genders: readonly (Gender | null | undefined)[],
) {
  evidence[role] = getConsistentGender(genders)
  if (genders.includes("male") && genders.includes("female")) {
    evidence.contradicted = [...(evidence.contradicted ?? []), role]
  }
}

/** Merges the evidence of the locales of the word's script, keeping a gender only when the locales agree on it, and the roles that any of them knows. */
function analyzeWhole(locales: readonly Locale[], word: string): WordEvidence {
  const merged: WordEvidence = {}
  // A patronymic of both genders is no usable evidence; `null` keeps that conflict until all locales are merged, so that the order of the locales does not matter.
  let patronymic: Gender | null | undefined
  for (const locale of locales) {
    if (!isWordOfScript(word, locale.script)) continue
    const evidence = locale.analyzeWord(word)
    if (evidence.given !== undefined) {
      merged.given = mergeGender(merged.given, evidence.given)
    }
    if (evidence.family !== undefined) {
      merged.family = mergeGender(merged.family, evidence.family)
    }
    if (evidence.patronymic !== undefined) {
      patronymic = mergeGender(patronymic, evidence.patronymic)
    }
    for (const role of evidence.known ?? []) {
      // A locale strengthens only its own evidence, not the evidence of another locale of the same script.
      if (evidence[role] !== undefined) merged.known = [...(merged.known ?? []), role]
    }
  }
  if (patronymic) merged.patronymic = patronymic
  return merged
}

function mergeGender(current: Gender | null | undefined, next: Gender | null): Gender | null {
  return current === undefined || current === next ? next : null
}

function isPatronymicOnly({ given, family, patronymic }: WordEvidence): boolean {
  return patronymic !== undefined && given === undefined && family === undefined
}

/** Returns whether every letter of the word belongs to the script. */
function isWordOfScript(word: string, script: RegExp): boolean {
  for (const char of word) {
    if (/\p{L}/u.test(char) && !script.test(char)) return false
  }
  return true
}

/** Returns the gender that all the given genders share, ignoring `null` and `undefined`, or `null` when they contradict each other or none is given. */
function getConsistentGender(genders: readonly (Gender | null | undefined)[]): Gender | null {
  let result: Gender | null = null
  for (const gender of genders) {
    if (!gender) continue
    if (result && result !== gender) return null
    result = gender
  }
  return result
}

/** Returns the value shared by all the given values, or `null` when they differ. */
function agree<T>(values: readonly (T | null)[]): T | null {
  const [first = null] = values
  return values.every(value => value === first) ? first : null
}
