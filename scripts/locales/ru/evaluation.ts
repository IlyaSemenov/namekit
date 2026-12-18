import type { EvaluationSetup, Sample } from "../../lib/evaluation"

/** How to evaluate Russian names: the family name is a word that starts with the label of its Wikidata item, and names are written as a given name alone, with and without the patronymic in either order, and with initials. */
export const evaluation: EvaluationSetup = {
  // A family name item is labeled in its male form, such as `Иванов` for `Анна Иванова`.
  isFamilyName: (word, familyLabel) => word.startsWith(familyLabel),
  forms: {
    "given name": sample => ({
      ...sample,
      name: sample.givenName,
      familyName: null,
      patronymic: null,
    }),
    "given name, family name": sample => ({
      ...sample,
      name: `${sample.givenName} ${sample.familyName}`,
      patronymic: null,
    }),
    "family name, given name": sample => ({
      ...sample,
      name: `${sample.familyName} ${sample.givenName}`,
      patronymic: null,
    }),
    "given name, patronymic, family name": sample => {
      const patronymic = getPatronymic(sample)
      if (patronymic === null) return null
      return { ...sample, patronymic }
    },
    "family name, given name, patronymic": sample => {
      const patronymic = getPatronymic(sample)
      if (patronymic === null) return null
      return {
        ...sample,
        name: `${sample.familyName} ${sample.givenName} ${patronymic}`,
        patronymic,
      }
    },
    "given name, patronymic": sample => {
      const patronymic = getPatronymic(sample)
      if (patronymic === null) return null
      return { ...sample, name: `${sample.givenName} ${patronymic}`, familyName: null, patronymic }
    },
    "family name, initials": sample => {
      const patronymic = getPatronymic(sample)
      const initials = [sample.givenName, patronymic].filter(word => word !== null)
      return {
        ...sample,
        name: [sample.familyName, ...initials.map(word => `${word[0]}.`)].join(" "),
        givenName: null,
        patronymic: null,
      }
    },
  },
}

// The endings of Russian patronymics, such as `Сергеевич`, `Сергеевна`, and `Ильинична`, exclude a second given name, such as `Роберт` in `Джон Роберт Холден`.
const patronymicEnding = /(?:ич|вна|чна)$/u

/** Returns the patronymic of a sample, the middle word of a label of three words, such as `Сергеевич` in `Сергей Сергеевич Митрохин`, or `null` when the label has no patronymic. */
function getPatronymic(sample: Sample): string | null {
  const words = sample.name.split(/\s+/u)
  return words.length === 3 && patronymicEnding.test(words[1]!) ? words[1]! : null
}
