import { describe, expect, it } from "bun:test"

import {
  getFamilyNameGender,
  getPatronymicBaseNames,
  getPatronymicGender,
  toRussianKey,
} from "./rules"

describe("toRussianKey", () => {
  it("lowercases and spells ё as е", () => {
    expect(toRussianKey("Пётр")).toBe("петр")
    expect(toRussianKey("СЕМЁНОВ")).toBe("семенов")
  })
})

describe("getFamilyNameGender", () => {
  it.each([
    ["иванов", "male"],
    ["иванова", "female"],
    ["семенов", "male"],
    ["ильин", "male"],
    ["ильина", "female"],
    ["вяземский", "male"],
    ["вяземская", "female"],
    ["трубецкой", "male"],
    ["толстой", "male"],
    ["толстая", "female"],
    ["белый", "male"],
  ] as const)("recognizes %s as %s", (key, gender) => {
    expect(getFamilyNameGender(key)).toBe(gender)
  })

  it.each([
    "шевченко",
    "ковальчук",
    "черных",
    "долгих",
    "бабич",
    "петросян",
    "джугашвили",
    "чавчавадзе",
  ])("recognizes %s without gender", key => {
    expect(getFamilyNameGender(key)).toBeNull()
  })

  it("ignores words that are too short for a suffix and a stem", () => {
    expect(getFamilyNameGender("лев")).toBeUndefined()
    expect(getFamilyNameGender("ян")).toBeUndefined()
  })

  it("ignores words without a family name suffix", () => {
    expect(getFamilyNameGender("анна")).toBeUndefined()
    expect(getFamilyNameGender("сергеевна")).toBeUndefined()
  })
})

describe("getPatronymicGender", () => {
  it.each([
    ["сергеевич", "male"],
    ["петрович", "male"],
    ["ильич", "male"],
    ["кузьмич", "male"],
    ["сергеевна", "female"],
    ["петровна", "female"],
    ["ильинична", "female"],
    ["никитична", "female"],
  ] as const)("recognizes %s as %s", (key, gender) => {
    expect(getPatronymicGender(key)).toBe(gender)
  })

  it("ignores other words", () => {
    expect(getPatronymicGender("иванов")).toBeUndefined()
    expect(getPatronymicGender("анна")).toBeUndefined()
  })
})

describe("getPatronymicBaseNames", () => {
  it.each([
    ["петрович", "петр"],
    ["юрьевич", "юрий"],
    ["сергеевич", "сергей"],
    ["дмитриевич", "дмитрий"],
    ["гарриевич", "гарри"],
    ["игоревич", "игорь"],
    ["никитич", "никита"],
    ["ильич", "илья"],
    ["варнавич", "варнава"],
    ["добрынич", "добрыня"],
    ["павлович", "павел"],
    ["михайлович", "михаил"],
    ["львович", "лев"],
    ["яковлевич", "яков"],
  ])("finds %s formed from %s", (key, name) => {
    expect(getPatronymicBaseNames(key)).toContain(name)
  })

  it("matches irregular patronymics only in their full form", () => {
    expect(getPatronymicBaseNames("павлич")).not.toContain("павел")
    expect(getPatronymicBaseNames("михайлевич")).not.toContain("михаил")
  })

  it("returns no names for family names that look formed from a short form", () => {
    // `Дёма` is short for `Демьян`, and `Яр` for `Ярослав`.
    expect(getPatronymicBaseNames("демич")).toEqual([])
    expect(getPatronymicBaseNames("ярович")).toEqual([])
    expect(getPatronymicBaseNames("ярикович")).toEqual([])
  })

  it("returns no names for words that do not end like a male patronymic", () => {
    expect(getPatronymicBaseNames("сергеевна")).toEqual([])
    expect(getPatronymicBaseNames("иванов")).toEqual([])
  })
})
