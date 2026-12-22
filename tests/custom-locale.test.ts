import { describe, expect, it } from "bun:test"

import { createParser, defineLocale, type Gender } from "namekit"
import { en, ru } from "namekit/locales"

// A locale of Elvish, a made-up language, written as a package user would write it: a given name and a patronymic of the father's name with `-dan` for a son and `-dis` for a daughter, without a family name.
const givenNames = new Map<string, Gender>([
  ["faelor", "male"],
  ["saelis", "female"],
])

const elvish = defineLocale({
  script: /\p{Script=Latin}/u,
  patterns: ["G", "GP"],
  analyzeWord(word) {
    const key = word.toLowerCase()
    const given = givenNames.get(key)
    const patronymic = key.endsWith("dis") ? "female" : key.endsWith("dan") ? "male" : undefined
    return {
      ...(given && { given }),
      ...(patronymic && { patronymic }),
    }
  },
})

describe("a custom locale", () => {
  const { parseName } = createParser([elvish])

  it("parses names by its evidence and patterns", () => {
    expect(parseName("Saelis Faelordis")).toEqual({
      givenName: "Saelis",
      familyName: null,
      middleName: null,
      patronymic: "Faelordis",
      suffix: null,
      gender: "female",
      genderConfidence: "high",
    })
  })

  it("finds the gender of an unknown given name by the patronymic", () => {
    expect(parseName("Iruvel Faelordan")).toMatchObject({
      givenName: "Iruvel",
      gender: "male",
      genderConfidence: "medium",
    })
  })

  it("works together with the bundled locales", () => {
    const parser = createParser([ru, elvish])
    expect(parser.parseName("Faelor Iruveldan")).toMatchObject({
      givenName: "Faelor",
      patronymic: "Iruveldan",
    })
    expect(parser.parseName("Иванова Анна")).toMatchObject({
      givenName: "Анна",
      familyName: "Иванова",
    })
  })

  it("shares the evidence with a bundled locale of the same script", () => {
    const parser = createParser([elvish, en])
    expect(parser.parseName("Michael Jordan")).toMatchObject({
      givenName: "Michael",
      familyName: null,
      patronymic: "Jordan",
    })
    // A male patronymic would contradict `Mary`, so `Jordan` stays a family name.
    expect(parser.parseName("Mary Jordan")).toMatchObject({
      familyName: "Jordan",
      patronymic: null,
    })
    // Elvish has no pattern of three words or with a comma, so these stay English.
    expect(parser.parseName("Mary Riordan Smith")).toMatchObject({
      middleName: "Riordan",
      familyName: "Smith",
    })
    expect(parser.parseName("Riordan, Mary")).toMatchObject({
      givenName: "Mary",
      familyName: "Riordan",
    })
  })
})
