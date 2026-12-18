import type { EvaluationSetup } from "../../lib/evaluation"

/** How to evaluate English names: the family name is a word equal to the label of its Wikidata item, and names are written as a given name alone, as in the label, with the family name first followed by a comma, and with an initial. */
export const evaluation: EvaluationSetup = {
  isFamilyName: (word, familyLabel) => word === familyLabel,
  forms: {
    "given name": sample => ({
      ...sample,
      name: sample.givenName,
      familyName: null,
      patronymic: null,
    }),
    "as written": sample => ({ ...sample, patronymic: null }),
    "family name, comma, given name": sample => {
      const words = sample.name.split(/\s+/u)
      // A label with words after the family name, such as `Debbie Wasserman Schultz` or `Brendan Sexton III`, has no such form.
      if (words.at(-1) !== sample.familyName) return null
      return {
        ...sample,
        name: `${sample.familyName}, ${words.slice(0, -1).join(" ")}`,
        patronymic: null,
      }
    },
    "initial, family name": sample => ({
      ...sample,
      name: `${sample.givenName[0]}. ${sample.familyName}`,
      givenName: null,
      patronymic: null,
    }),
  },
}
