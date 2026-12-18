import { createGivenNameDictionary } from "../../dictionary"
import { defineLocale } from "../../locale"

import * as givenNameLists from "./names.generated"
import {
  getFamilyNameGender,
  getPatronymicBaseNames,
  getPatronymicGender,
  toRussianKey,
} from "./rules"

const givenNames = /* @__PURE__ */ createGivenNameDictionary(givenNameLists)

const knownPatronymic = ["patronymic"] as const

/** Returns whether a key is a male patronymic formed from a male given name of the dictionary, such as `сергеевич` from `сергей`. */
function isPatronymicOfGivenName(key: string): boolean {
  return getPatronymicBaseNames(key).some(name => givenNames.get(name) === "male")
}

/**
 * The Russian locale: Cyrillic given names, family names, and patronymics, in the orders `Анна Петрова`, `Петрова Анна`, `Анна Сергеевна`, `Петрова Анна Сергеевна`, and `Анна Сергеевна Петрова`.
 *
 * Recognizes given names by a dictionary, and family names and patronymics by their suffixes.
 * A male patronymic is a known name when the given name it is formed from, such as `Сергей` for `Сергеевич`, is derived and is a male name of the dictionary.
 * The word keeps its family name form either way.
 */
export const ru = /* @__PURE__ */ defineLocale({
  script: /\p{Script=Cyrillic}/u,
  patterns: ["G", "F", "GF", "FG", "GP", "FGP", "GPF", "F,G", "F,GP"],
  analyzeWord(word) {
    const key = toRussianKey(word)
    const given = givenNames.get(key)
    const family = getFamilyNameGender(key)
    const patronymic = getPatronymicGender(key)
    return {
      ...(given !== undefined && { given }),
      ...(family !== undefined && { family }),
      ...(patronymic && { patronymic }),
      // `-ич` forms both male patronymics and family names, such as `Бабич`; next to a known given name, a patronymic of a known given name outweighs the family name form.
      ...(patronymic === "male" && isPatronymicOfGivenName(key) && { known: knownPatronymic }),
    }
  },
})
