import { createGivenNameDictionary } from "../../dictionary"
import { defineLocale } from "../../locale"

import * as givenNameLists from "./names.generated"
import { toEnglishKey } from "./rules"

const givenNames = /* @__PURE__ */ createGivenNameDictionary(givenNameLists)

/**
 * The English locale: Latin-script given names in the orders `John Smith`, `John Michael Smith`, and `Smith, John Michael`, with generational suffixes such as `Jr.` and `III`.
 *
 * Recognizes given names by a dictionary; family names have no recognizable form, so a family name is found only by its position next to a known given name or an initial.
 */
export const en = /* @__PURE__ */ defineLocale({
  script: /\p{Script=Latin}/u,
  patterns: ["G", "GF", "GMF", "GMMF", "F,G", "F,GM", "F,GMM"],
  // `V` is left out: it cannot be told from an initial.
  suffixes: ["jr", "jnr", "sr", "snr", "ii", "iii", "iv"],
  analyzeWord(word) {
    const given = givenNames.get(toEnglishKey(word))
    return given === undefined ? {} : { given }
  },
})
