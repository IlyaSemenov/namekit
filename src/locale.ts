import { isWord } from "./tokenize"

/** The grammatical gender of a person's name. */
export type Gender = "male" | "female"

/**
 * Roles that a single word can fill in a name, with the gender each role implies.
 *
 * A present role key, `given`, `family`, or `patronymic`, means the word has evidence for the role, such as a dictionary entry or a suffix; its value is the implied gender, or `null` when the evidence does not imply one.
 * An absent role key means the locale has no evidence for the role.
 * A middle name has no key: the parser finds it by its position in a pattern.
 */
export interface WordEvidence {
  /** The word is a known given name, such as `Анна`. */
  given?: Gender | null
  /** The word has the form of a family name, such as `Иванова`. */
  family?: Gender | null
  /** The word has the form of a patronymic, such as `Сергеевна`, which always implies a gender. */
  patronymic?: Gender
  /**
   * Roles whose evidence is a known name rather than the form of the word, such as a patronymic formed from a known given name, as `Сергеевич` from `Сергей`.
   *
   * Next to a known given name, such evidence weighs as much as the given name, so that, other things being equal, it outweighs the form of another role, such as the family name `Бабич` that `-ич` also forms.
   * A listed role strengthens only the evidence for it in the same object, and has no effect without it.
   */
  known?: readonly ("family" | "patronymic")[]
}

/**
 * The names of one language, which the parser combines with the other locales.
 *
 * The parser tries every pattern of every locale whose script occurs in the input and chooses the assignment of roles that the evidence supports best.
 */
export interface Locale {
  /** Matches one letter of the script of the words the locale analyzes, such as `/\p{Script=Cyrillic}/u`; it must not have the `g` or `y` flag, which makes a match depend on the previous one. */
  script: RegExp
  /**
   * Name orders the locale accepts, one letter per word: `G` for a given name, `F` for a family name, `M` for a middle name, and `P` for a patronymic.
   *
   * A comma marks where the input must have its comma, such as `F,G` for `Smith, John`.
   * A pattern has at most one given name, family name, and patronymic.
   */
  patterns: readonly string[]
  /**
   * Generational suffixes, such as `jr` and `iii`, in lowercase, in NFC, and without a period.
   *
   * The parser recognizes a suffix in any case and with or without a period, at the end of a name or before a comma, and returns it as `suffix`; the patterns do not include it.
   * With several locales, the suffixes of each apply to every name, whatever its script.
   */
  suffixes?: readonly string[]
  /**
   * Returns the evidence for the roles of a word of the locale's script.
   *
   * The parser passes the word as written, in NFC and with each hyphen written as `-`; the locale normalizes its case and spelling itself.
   * The locale gets a hyphenated word whole when all its letters are of the locale's script, and each part of that script on its own.
   */
  analyzeWord(word: string): WordEvidence
}

/**
 * Checks a locale and returns it.
 *
 * Throws when `script` has the `g` or `y` flag, or a pattern or a suffix is invalid, such as the pattern `GX` or the suffix `Jr.`, so that a mistake surfaces where the locale is defined rather than as names that are never recognized.
 *
 * @example
 * const elvish = defineLocale({
 *   script: /\p{Script=Latin}/u,
 *   patterns: ["G", "GP"],
 *   analyzeWord: (word) => (word.endsWith("dis") ? { patronymic: "female" } : {}),
 * })
 */
export function defineLocale(locale: Locale): Locale {
  if (locale.script.global || locale.script.sticky) {
    throw new Error(`Invalid locale script ${locale.script}: it has the g or y flag.`)
  }
  for (const pattern of locale.patterns) {
    validatePattern(pattern)
  }
  for (const suffix of locale.suffixes ?? []) {
    // The parser looks up a suffix in this form, so another one would never match.
    if (!isWord(suffix) || suffix !== suffix.normalize("NFC").toLowerCase()) {
      throw new Error(
        `Invalid locale suffix ${JSON.stringify(suffix)}: it is not a single word in lowercase, in NFC, and without a period.`,
      )
    }
  }
  return locale
}

/** Throws when a pattern of `Locale.patterns` is invalid. */
function validatePattern(pattern: string) {
  const fail = (reason: string): never => {
    throw new Error(`Invalid locale pattern ${JSON.stringify(pattern)}: ${reason}.`)
  }
  const parts = pattern.split(",")
  if (parts.length > 2) fail("it has more than one comma")
  if (parts.some(part => !part))
    fail("it has no roles before or after the comma, or no roles at all")
  const roles = parts.join("").split("")
  for (const role of roles) {
    if (!["G", "F", "M", "P"].includes(role)) fail(`it has an unknown role ${JSON.stringify(role)}`)
  }
  for (const role of ["G", "F", "P"]) {
    if (roles.filter(other => other === role).length > 1) fail(`it has more than one ${role}`)
  }
}
