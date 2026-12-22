import { describe, expect, it } from "bun:test"

import { createParser } from "namekit"
import { en, ru } from "namekit/locales"

const { parseName } = createParser([ru, en])

describe("parseName", () => {
  it.each([
    ["Илья Семенов", "Илья", "Семенов", "male"],
    ["Семенов Илья", "Илья", "Семенов", "male"],
    ["Анна Иванова", "Анна", "Иванова", "female"],
    ["Иванова Анна", "Анна", "Иванова", "female"],
    ["Петрова Анна Сергеевна", "Анна", "Петрова", "female"],
    ["Анна Сергеевна Петрова", "Анна", "Петрова", "female"],
    ["Саша Иванов", "Саша", "Иванов", "male"],
    ["Саша Иванова", "Саша", "Иванова", "female"],
    ["Саша", "Саша", null, null],
    ["Женя", "Женя", null, null],
    ["Никита", "Никита", null, "male"],
    ["Илья", "Илья", null, "male"],
    ["Любовь", "Любовь", null, "female"],
    ["John Smith", "John", "Smith", "male"],
    ["Smith, John", "John", "Smith", "male"],
    ["John Michael Smith", "John", "Smith", "male"],
    ["Mary Johnson", "Mary", "Johnson", "female"],
    ["Alex", "Alex", null, null],
    ["admin", null, null, null],
    ["", null, null, null],
  ])("parses %j", (input, givenName, familyName, gender) => {
    expect(parseName(input)).toMatchObject({ givenName, familyName, gender })
  })

  it("returns every part of a full Russian name", () => {
    expect(parseName("Петрова Анна Сергеевна")).toEqual({
      givenName: "Анна",
      familyName: "Петрова",
      middleName: null,
      patronymic: "Сергеевна",
      suffix: null,
      gender: "female",
      genderConfidence: "high",
    })
  })

  it("returns a middle name", () => {
    expect(parseName("John Michael Smith").middleName).toBe("Michael")
  })

  it("returns a generational suffix", () => {
    for (const input of [
      "John Smith Jr.",
      "John Smith, Jr.",
      "Smith, John, Jr.",
      "Smith Jr., John",
    ]) {
      expect(parseName(input)).toMatchObject({
        givenName: "John",
        familyName: "Smith",
        suffix: "Jr.",
      })
    }
  })

  it("ignores surrounding and repeated whitespace", () => {
    expect(parseName("  Иванова \t  Анна ")).toMatchObject({
      givenName: "Анна",
      familyName: "Иванова",
    })
  })

  it("keeps the spelling and case of the input", () => {
    expect(parseName("СЕМЁНОВ пётр")).toMatchObject({
      givenName: "пётр",
      familyName: "СЕМЁНОВ",
      gender: "male",
    })
    expect(parseName("Семенов Петр")).toMatchObject({
      givenName: "Петр",
      familyName: "Семенов",
      gender: "male",
    })
  })

  it("recognizes decomposed Unicode", () => {
    expect(parseName("Пётр Семёнов".normalize("NFD"))).toMatchObject({
      givenName: "Пётр",
      familyName: "Семёнов",
    })
  })
})
