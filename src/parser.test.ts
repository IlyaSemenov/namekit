import { describe, expect, it } from "bun:test"

import { defineLocale, type WordEvidence } from "./locale"
import { createParser, parseNameWith } from "./parser"

// Test locales with fixed evidence, so that the tests check the algorithm rather than real dictionaries.
const cyrillicWords: Record<string, WordEvidence> = {
  анна: { given: "female" },
  мария: { given: "female" },
  саша: { given: null },
  иван: { given: "male" },
  роман: { given: "male" },
  галина: { given: "female", family: "female" },
  марина: { given: "female", family: "female" },
  петров: { family: "male" },
  петрова: { family: "female" },
  водкин: { family: "male" },
  шевченко: { family: null },
  бабич: { family: null, patronymic: "male" },
  петрович: { family: null, patronymic: "male", known: ["patronymic"] },
  абрамович: { family: null, patronymic: "male", known: ["family"] },
  семенович: { family: null, patronymic: "male", known: ["family", "patronymic"] },
  сергеевна: { patronymic: "female" },
}
const cyrillic = defineLocale({
  script: /\p{Script=Cyrillic}/u,
  patterns: ["G", "F", "GF", "FG", "GP", "FGP", "GPF", "F,G", "F,GP"],
  analyzeWord: word => cyrillicWords[word.toLowerCase()] ?? {},
})

const latinWords: Record<string, WordEvidence> = {
  john: { given: "male" },
  mary: { given: "female" },
  alex: { given: null },
  // A hyphenated name whose parts are not names, so that only the whole word is recognized.
  "fae-lor": { given: "female" },
}
const latin = defineLocale({
  script: /\p{Script=Latin}/u,
  patterns: ["G", "GF", "GMF", "F,G", "F,GM"],
  suffixes: ["jr", "iii"],
  analyzeWord: word => latinWords[word.toLowerCase()] ?? {},
})

const locales = [cyrillic, latin]

function parse(input: string) {
  return parseNameWith(locales, input)
}

describe("parseNameWith", () => {
  it("assigns roles by the evidence of each word", () => {
    expect(parse("Петрова Анна Сергеевна")).toEqual({
      givenName: "Анна",
      familyName: "Петрова",
      middleName: null,
      patronymic: "Сергеевна",
      suffix: null,
      gender: "female",
      genderConfidence: "high",
    })
  })

  it("reads both name orders", () => {
    expect(parse("Анна Петрова")).toMatchObject({ givenName: "Анна", familyName: "Петрова" })
    expect(parse("Петрова Анна")).toMatchObject({ givenName: "Анна", familyName: "Петрова" })
  })

  it("keeps the spelling of the input", () => {
    expect(parse("пЕТРОВА анна")).toMatchObject({ givenName: "анна", familyName: "пЕТРОВА" })
  })

  describe("gender", () => {
    it("is high when several parts agree", () => {
      expect(parse("Анна Петрова")).toMatchObject({ gender: "female", genderConfidence: "high" })
    })

    it("is medium when a single part implies it", () => {
      expect(parse("Анна")).toMatchObject({ gender: "female", genderConfidence: "medium" })
      expect(parse("Саша Петров")).toMatchObject({ gender: "male", genderConfidence: "medium" })
    })

    it("is unknown for a unisex name alone", () => {
      expect(parse("Саша")).toMatchObject({
        givenName: "Саша",
        gender: null,
        genderConfidence: null,
      })
    })

    it("is unknown when the parts contradict each other", () => {
      expect(parse("Иван Петрова")).toMatchObject({
        givenName: "Иван",
        familyName: "Петрова",
        gender: null,
        genderConfidence: null,
      })
    })
  })

  it("keeps a word recognized only as a patronymic in that role even when it contradicts the given name", () => {
    expect(parse("Иван Сергеевна")).toMatchObject({
      givenName: "Иван",
      familyName: null,
      patronymic: "Сергеевна",
      gender: null,
    })
  })

  it("returns an empty result when two words require the patronymic role", () => {
    const patronymics = defineLocale({
      script: /\p{Script=Latin}/u,
      patterns: ["GP", "PG"],
      analyzeWord: () => ({ patronymic: "male" }),
    })
    expect(parseNameWith([patronymics], "Foo Bar")).toEqual({
      givenName: null,
      familyName: null,
      middleName: null,
      patronymic: null,
      suffix: null,
      gender: null,
      genderConfidence: null,
    })
  })

  it("reads a word recognized only as a patronymic in another role when no pattern has a patronymic in its place", () => {
    const patronymics = defineLocale({
      script: /\p{Script=Latin}/u,
      patterns: ["GP"],
      analyzeWord: word => (word === "Riordan" ? { patronymic: "male" } : {}),
    })
    expect(parseNameWith([patronymics, latin], "Riordan, Mary")).toMatchObject({
      givenName: "Mary",
      familyName: "Riordan",
    })
  })

  describe("ambiguity", () => {
    it("prefers a dictionary given name over a family name suffix", () => {
      expect(parse("Галина")).toMatchObject({ givenName: "Галина", familyName: null })
      expect(parse("Галина Петрова")).toMatchObject({ givenName: "Галина", familyName: "Петрова" })
    })

    it("leaves the parts unknown when both orders are equally likely but keeps a shared gender", () => {
      expect(parse("Марина Галина")).toMatchObject({
        givenName: null,
        familyName: null,
        gender: "female",
        genderConfidence: "high",
      })
      expect(parse("Роман Иван")).toMatchObject({
        givenName: null,
        gender: "male",
        genderConfidence: "medium",
      })
    })

    it("leaves a part unknown when the readings disagree on it", () => {
      // `Бабич` is both a family name and a patronymic.
      expect(parse("Иван Бабич")).toMatchObject({
        givenName: "Иван",
        familyName: null,
        patronymic: null,
        gender: "male",
      })
    })

    it("prefers a reading without contradictions", () => {
      expect(parse("Анна Бабич")).toMatchObject({
        givenName: "Анна",
        familyName: "Бабич",
        patronymic: null,
        gender: "female",
      })
    })

    it("prefers known evidence to the form of a word", () => {
      expect(parse("Иван Петрович")).toMatchObject({
        givenName: "Иван",
        familyName: null,
        patronymic: "Петрович",
        gender: "male",
      })
      expect(parse("Иван Абрамович")).toMatchObject({
        givenName: "Иван",
        familyName: "Абрамович",
        patronymic: null,
        gender: "male",
      })
    })

    it("weighs known evidence as a known name next to a unisex given name", () => {
      expect(parse("Саша Петрович")).toMatchObject({
        patronymic: "Петрович",
        suffix: null,
        gender: "male",
        genderConfidence: "medium",
      })
    })

    it("weighs known evidence as a form next to an initial or an unknown given name", () => {
      for (const input of ["И. Петрович", "Гиви Петрович"]) {
        expect(parse(input)).toMatchObject({ familyName: null, patronymic: null })
      }
    })

    it("leaves a part unknown when known evidence supports several readings", () => {
      expect(parse("Иван Семенович")).toMatchObject({
        givenName: "Иван",
        familyName: null,
        patronymic: null,
        gender: "male",
      })
    })

    it("prefers a reading without contradictions to known evidence", () => {
      expect(parse("Анна Петрович")).toMatchObject({
        givenName: "Анна",
        familyName: "Петрович",
        patronymic: null,
        gender: "female",
      })
    })
  })

  it("reads an unknown given name next to a recognized family name", () => {
    expect(parse("Гиви Петров")).toMatchObject({
      givenName: "Гиви",
      familyName: "Петров",
      gender: "male",
    })
  })

  it("follows the comma", () => {
    expect(parse("Петрова, Анна Сергеевна")).toMatchObject({
      givenName: "Анна",
      familyName: "Петрова",
      patronymic: "Сергеевна",
    })
    expect(parse("Smith, John")).toMatchObject({ givenName: "John", familyName: "Smith" })
  })

  it("reads middle names by position", () => {
    expect(parse("John Michael Smith")).toMatchObject({
      givenName: "John",
      middleName: "Michael",
      familyName: "Smith",
    })
  })

  describe("generational suffixes", () => {
    it("returns a suffix as written apart from the other parts", () => {
      expect(parse("John Michael Smith Jr.")).toEqual({
        givenName: "John",
        familyName: "Smith",
        middleName: "Michael",
        patronymic: null,
        suffix: "Jr.",
        gender: "male",
        genderConfidence: "medium",
      })
      expect(parse("Smith, John, III")).toMatchObject({
        givenName: "John",
        familyName: "Smith",
        suffix: "III",
      })
    })

    it("recognizes a suffix in any case, with or without a period", () => {
      for (const suffix of ["Jr", "Jr.", "jr", "JR."]) {
        expect(parse(`John Smith ${suffix}`)).toMatchObject({ familyName: "Smith", suffix })
      }
    })

    it("reads a suffix after a given name alone", () => {
      expect(parse("John III")).toMatchObject({
        givenName: "John",
        familyName: null,
        suffix: "III",
      })
    })

    it("reads a suffix after an initial and a family name", () => {
      expect(parse("J. Smith III")).toMatchObject({
        givenName: null,
        familyName: "Smith",
        suffix: "III",
        gender: null,
      })
    })

    it("recognizes the suffixes of a locale in a name of another script", () => {
      expect(parse("Иван Петров III")).toMatchObject({
        givenName: "Иван",
        familyName: "Петров",
        suffix: "III",
      })
    })

    it("gives no evidence", () => {
      expect(parse("Qwerty Smith Jr.")).toEqual(parse(""))
      expect(parse("Alex Smith Jr.")).toMatchObject({ suffix: "Jr.", gender: null })
    })

    it("returns no suffix when nothing else is recognized", () => {
      for (const input of ["J. III", "Иван Мария III"]) {
        expect(parse(input)).toEqual(parse(""))
      }
      // The readings agree only on the gender.
      expect(parse("Роман Иван III")).toMatchObject({
        givenName: null,
        familyName: null,
        suffix: "III",
        gender: "male",
      })
    })

    it("recognizes no suffix without a locale that lists it", () => {
      expect(parseNameWith([cyrillic], "Иван Петров Jr.")).toEqual(parse(""))
    })
  })

  describe("initials", () => {
    it("skips initials but uses them to find the family name", () => {
      expect(parse("Петров И. И.")).toMatchObject({
        givenName: null,
        familyName: "Петров",
        patronymic: null,
        gender: "male",
      })
      expect(parse("J. Smith")).toMatchObject({
        givenName: null,
        familyName: "Smith",
        gender: null,
      })
    })

    it("keeps the other parts next to an initial", () => {
      expect(parse("John F. Smith")).toMatchObject({
        givenName: "John",
        middleName: null,
        familyName: "Smith",
      })
    })
  })

  describe("hyphenated words", () => {
    it("reads a given name of known parts", () => {
      expect(parse("Анна-Мария Петрова")).toMatchObject({
        givenName: "Анна-Мария",
        gender: "female",
        genderConfidence: "high",
      })
    })

    it("reads a family name by its last part", () => {
      expect(parse("Иван Петров-Водкин")).toMatchObject({
        familyName: "Петров-Водкин",
        gender: "male",
        genderConfidence: "high",
      })
    })

    it("reads a word with a Unicode hyphen and keeps it as written", () => {
      expect(parse("Анна\u2011Мария Петрова")).toMatchObject({
        givenName: "Анна\u2011Мария",
        gender: "female",
        genderConfidence: "high",
      })
    })

    it("passes a locale the whole word with each Unicode hyphen written as a hyphen-minus", () => {
      expect(parse("Fae\u2010Lor")).toMatchObject({ givenName: "Fae\u2010Lor", gender: "female" })
      expect(parse("Fae\u2011Lor")).toMatchObject({ givenName: "Fae\u2011Lor", gender: "female" })
    })

    it("has no gender when the parts of a given name imply different genders", () => {
      expect(parse("Анна-Иван")).toMatchObject({ givenName: "Анна-Иван", gender: null })
      expect(parse("Анна-Иван Петрова")).toMatchObject({
        givenName: "Анна-Иван",
        familyName: "Петрова",
        gender: null,
      })
    })

    it("has no gender when the parts of a family name imply different genders", () => {
      expect(parse("Анна Водкин-Петрова")).toMatchObject({
        givenName: "Анна",
        familyName: "Водкин-Петрова",
        gender: null,
      })
      expect(parse("Анна Петрова-Водкин")).toMatchObject({
        familyName: "Петрова-Водкин",
        gender: null,
      })
    })

    it("keeps the role of a word whose parts imply different genders", () => {
      expect(parse("Водкин-Петрова И.")).toMatchObject({
        givenName: null,
        familyName: "Водкин-Петрова",
        gender: null,
      })
      expect(parse("Анна-Иван Галина")).toMatchObject({
        givenName: "Анна-Иван",
        familyName: "Галина",
        gender: null,
      })
    })

    it("ignores a conflict in the given name when the word is read as a family name", () => {
      expect(parse("Анна Иван-Галина")).toMatchObject({
        givenName: "Анна",
        familyName: "Иван-Галина",
        gender: "female",
      })
    })
  })

  it("combines the words of several scripts", () => {
    expect(parse("Mary Петрова")).toMatchObject({
      givenName: "Mary",
      familyName: "Петрова",
      gender: "female",
      genderConfidence: "high",
    })
  })

  it("ignores a patronymic that locales of the same script give different genders, in any order", () => {
    const createLocale = (patronymic: "male" | "female") =>
      defineLocale({
        script: /\p{Script=Latin}/u,
        patterns: ["GP"],
        analyzeWord: word => (word === "Bar" ? { patronymic } : {}),
      })
    const male = createLocale("male")
    const female = createLocale("female")
    for (const order of [
      [male, female, male],
      [male, male, female],
      [female, male, male],
    ]) {
      expect(parseNameWith(order, "Foo Bar").patronymic).toBeNull()
    }
  })

  describe("known evidence of locales of the same script", () => {
    const createLocale = (evidence: WordEvidence) =>
      defineLocale({
        script: /\p{Script=Latin}/u,
        patterns: ["GF", "GP"],
        analyzeWord: word => (word === "Bar" ? evidence : word === "John" ? { given: "male" } : {}),
      })
    const form = createLocale({ family: null, patronymic: "male" })

    it("strengthens the evidence of the locale that knows it, in any order", () => {
      const known = createLocale({ patronymic: "male", known: ["patronymic"] })
      for (const order of [
        [form, known],
        [known, form],
      ]) {
        expect(parseNameWith(order, "John Bar")).toMatchObject({
          familyName: null,
          patronymic: "Bar",
        })
      }
    })

    it("keeps the known evidence of each locale, in any order", () => {
      const knownFamily = createLocale({ family: null, known: ["family"] })
      const knownPatronymic = createLocale({ patronymic: "male", known: ["patronymic"] })
      for (const order of [
        [knownFamily, knownPatronymic],
        [knownPatronymic, knownFamily],
      ]) {
        expect(parseNameWith(order, "John Bar")).toMatchObject({
          familyName: null,
          patronymic: null,
        })
      }
    })

    it("does not strengthen the evidence of another locale, in any order", () => {
      const knownWithoutEvidence = createLocale({ known: ["family"] })
      for (const order of [
        [form, knownWithoutEvidence],
        [knownWithoutEvidence, form],
      ]) {
        expect(parseNameWith(order, "John Bar")).toMatchObject({
          familyName: null,
          patronymic: null,
        })
      }
    })
  })

  it("ignores a word that mixes scripts", () => {
    // The first letter is a Latin `A`.
    expect(parse("Aнна")).toMatchObject({ givenName: null })
  })

  describe("unrecognized input", () => {
    it.each([
      "",
      "   ",
      "admin",
      "Zyx Qwerty",
      "Петров Иван Сергеевич Младший Второй",
      "user@example.com",
      "Alex 2",
    ])("returns no parts for %j", input => {
      expect(parse(input)).toEqual({
        givenName: null,
        familyName: null,
        middleName: null,
        patronymic: null,
        suffix: null,
        gender: null,
        genderConfidence: null,
      })
    })
  })
})

describe("createParser", () => {
  it("uses only the given locales", () => {
    const parser = createParser([latin])
    expect(parser.parseName("Анна Петрова").givenName).toBeNull()
    expect(parser.parseName("Mary Smith").givenName).toBe("Mary")
  })

  it("returns convenience results that agree with parseName", () => {
    const parser = createParser(locales)
    for (const input of ["Анна Петрова", "Саша", "Марина Галина", "admin"]) {
      const parsed = parser.parseName(input)
      expect(parser.getGivenName(input)).toBe(parsed.givenName)
      expect(parser.guessGender(input)).toBe(parsed.gender)
    }
  })
})
