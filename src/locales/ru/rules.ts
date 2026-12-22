import type { Gender } from "../../locale"

/** Returns the dictionary key of a Russian word: lowercase, with `ё` spelled as `е`, as dictionaries and documents spell it either way. */
export function toRussianKey(word: string): string {
  return word.toLowerCase().replaceAll("ё", "е")
}

// Each suffix needs a stem of at least two letters, so that short given names, such as `Лев` or `Ян`, do not look like family names.
const maleFamilyName = /..(?:ов|ев|ин|ын|ский|цкий|ской|цкой|ой|ый)$/u
const femaleFamilyName = /..(?:ова|ева|ина|ына|ская|цкая|ая)$/u
// Ukrainian, Belarusian, Georgian, Armenian, and adjectival plural family names, which do not change with gender; `-ич` is also a male patronymic, and the context decides.
const neutralFamilyName = /..(?:енко|ко|ук|юк|их|ых|швили|дзе|ян|янц|ич)$/u

/**
 * Returns the gender implied by the form of a Russian family name, `null` for a form that does not change with gender, or `undefined` when the word does not have the form of a family name.
 *
 * Many given names share these endings, such as `Галина` or `Валентин`; the parser weighs a dictionary given name above this evidence.
 */
export function getFamilyNameGender(key: string): Gender | null | undefined {
  if (maleFamilyName.test(key)) return "male"
  if (femaleFamilyName.test(key)) return "female"
  if (neutralFamilyName.test(key)) return null
  return undefined
}

const malePatronymic = /..ич$/u
const femalePatronymic = /..(?:овна|евна|ична)$/u

/** Returns the gender of a Russian patronymic, such as `Сергеевна` or `Ильич`, or `undefined` when the word does not have the form of a patronymic. */
export function getPatronymicGender(key: string): Gender | undefined {
  if (malePatronymic.test(key)) return "male"
  if (femalePatronymic.test(key)) return "female"
  return undefined
}

// The endings of male patronymics with the endings of the given names they are formed from, such as `Сергеевич` from `Сергей` or `Петрович` from `Петр`; the first ending that matches applies, so a longer ending precedes the shorter one it ends with.
const malePatronymicEndings: readonly (readonly [string, readonly string[]])[] = [
  ["ьевич", ["ий"]],
  ["иевич", ["ий", "и"]],
  ["ович", [""]],
  ["евич", ["й", "ь"]],
]
// Male patronymics whose given name the endings above do not recover: those whose stem changes, such as `Павлович` from `Павел`, and those in `-ич` alone, such as `Ильич` from `Илья`.
// The names with a patronymic in `-ич` are listed rather than derived, because diminutives form none: `Демич` is a family name, not a patronymic from `Дёма`.
const irregularPatronymics = new Map([
  ["михайлович", "михаил"],
  ["павлович", "павел"],
  ["львович", "лев"],
  ["яковлевич", "яков"],
  ["варнавич", "варнава"],
  ["добрынич", "добрыня"],
  ["ильич", "илья"],
  ["кузьмич", "кузьма"],
  ["лукич", "лука"],
  ["минич", "мина"],
  ["никитич", "никита"],
  ["саввич", "савва"],
  ["фомич", "фома"],
])

// Given names of the dictionary that do not make a word a known patronymic, because it is more likely a family name: `Ярович` is one, and the patronymic from `Ярослав`, the full name of `Яр`, is `Ярославович`.
const excludedPatronymicBases = new Set(["ник", "свят", "тим", "фил", "эд", "яр", "ярик"])

/** Returns the candidate keys of the given name that a male patronymic key is formed from, such as `сергей` for `сергеевич`, or none when the key does not end like a male patronymic or its only base name is excluded, such as `яр` for `ярович`. */
export function getPatronymicBaseNames(key: string): string[] {
  const irregular = irregularPatronymics.get(key)
  if (irregular) return [irregular]
  for (const [ending, nameEndings] of malePatronymicEndings) {
    if (!key.endsWith(ending)) continue
    const stem = key.slice(0, -ending.length)
    return nameEndings
      .map(nameEnding => stem + nameEnding)
      .filter(name => !excludedPatronymicBases.has(name))
  }
  return []
}
