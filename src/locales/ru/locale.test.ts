import { describe, expect, it } from "bun:test"

import { createParser } from "../../parser"

import { ru } from "./locale"

const { parseName } = createParser([ru])

describe("ru", () => {
  it("recognizes male given names ending in -а and -я", () => {
    for (const name of ["Никита", "Илья", "Кузьма", "Фома", "Савва", "Лука"]) {
      expect(parseName(name)).toMatchObject({ givenName: name, gender: "male" })
    }
  })

  it("recognizes female given names ending in a consonant", () => {
    expect(parseName("Любовь")).toMatchObject({ gender: "female" })
    expect(parseName("Нинель")).toMatchObject({ gender: "female" })
  })

  it("recognizes common diminutives", () => {
    expect(parseName("Дима")).toMatchObject({ givenName: "Дима", gender: "male" })
    expect(parseName("Маша")).toMatchObject({ givenName: "Маша", gender: "female" })
  })

  it("leaves the gender of unisex diminutives unknown", () => {
    for (const name of ["Саша", "Женя", "Валя", "Шура", "Слава", "Сеня"]) {
      expect(parseName(name)).toMatchObject({ givenName: name, gender: null })
    }
  })

  it("recognizes common names that the Wikidata snapshot lacks", () => {
    expect(parseName("Арина")).toMatchObject({
      givenName: "Арина",
      familyName: null,
      gender: "female",
    })
    expect(parseName("Тамерлан")).toMatchObject({ givenName: "Тамерлан", gender: "male" })
    expect(parseName("Данил")).toMatchObject({ givenName: "Данил", gender: "male" })
  })

  it("leaves the gender unknown for names whose gender varies by language", () => {
    for (const name of ["Адель", "Ника", "Даниэль"]) {
      expect(parseName(name)).toMatchObject({ givenName: name, gender: null })
    }
  })

  it("matches names spelled with ё or е", () => {
    expect(parseName("Пётр")).toMatchObject({ givenName: "Пётр", gender: "male" })
    expect(parseName("Петр")).toMatchObject({ givenName: "Петр", gender: "male" })
    expect(parseName("Артем Семенов")).toMatchObject({
      givenName: "Артем",
      gender: "male",
      genderConfidence: "high",
    })
  })

  it("reads a family name alone", () => {
    expect(parseName("Иванова")).toMatchObject({
      givenName: null,
      familyName: "Иванова",
      gender: "female",
    })
  })

  it("reads family names that do not change with gender", () => {
    expect(parseName("Ольга Шевченко")).toMatchObject({
      givenName: "Ольга",
      familyName: "Шевченко",
      gender: "female",
      genderConfidence: "medium",
    })
    expect(parseName("Шевченко Тарас")).toMatchObject({
      givenName: "Тарас",
      familyName: "Шевченко",
      gender: "male",
    })
  })

  it("reads a given name with a patronymic", () => {
    expect(parseName("Анна Сергеевна")).toMatchObject({
      givenName: "Анна",
      patronymic: "Сергеевна",
      gender: "female",
      genderConfidence: "high",
    })
    expect(parseName("Лев Николаевич Толстой")).toMatchObject({
      givenName: "Лев",
      familyName: "Толстой",
      patronymic: "Николаевич",
      gender: "male",
    })
  })

  it("reads a male patronymic of a known given name rather than a family name", () => {
    expect(parseName("Иван Петрович")).toMatchObject({
      givenName: "Иван",
      familyName: null,
      patronymic: "Петрович",
      gender: "male",
      genderConfidence: "high",
    })
    expect(parseName("Владимир Ильич")).toMatchObject({ patronymic: "Ильич" })
    // A family name with the form of such a patronymic is read as one after a given name.
    expect(parseName("Роман Абрамович")).toMatchObject({
      familyName: null,
      patronymic: "Абрамович",
    })
  })

  it("reads a family name with the form of a male patronymic where a patronymic does not fit", () => {
    expect(parseName("Анна Семенович")).toMatchObject({
      givenName: "Анна",
      familyName: "Семенович",
      patronymic: null,
      gender: "female",
    })
    expect(parseName("Роман Аркадьевич Абрамович")).toMatchObject({
      familyName: "Абрамович",
      patronymic: "Аркадьевич",
    })
  })

  it("leaves the role of a word with the form of a male patronymic ambiguous next to an initial or an unknown given name", () => {
    // `Айсель` is missing from the dictionary.
    for (const input of ["А. Семенович", "Айсель Павлович"]) {
      expect(parseName(input)).toMatchObject({ familyName: null, patronymic: null, gender: null })
    }
  })

  it("leaves the role ambiguous when the patronymic has no known base name", () => {
    // `Демич` and `Ярович` look formed from the short forms `Дёма` and `Яр`, which are not used to recognize patronymics.
    for (const input of ["Иван Бабич", "Юрий Демич", "Николай Ярович", "Василий Ярикович"]) {
      expect(parseName(input)).toMatchObject({
        givenName: input.split(" ")[0],
        familyName: null,
        patronymic: null,
        gender: "male",
      })
    }
  })

  it("reads initials", () => {
    expect(parseName("Иванов И.И.")).toMatchObject({
      givenName: null,
      familyName: "Иванов",
      gender: "male",
    })
    expect(parseName("И. И. Иванова")).toMatchObject({ familyName: "Иванова", gender: "female" })
  })

  it("reads hyphenated names", () => {
    expect(parseName("Анна-Мария Петрова")).toMatchObject({
      givenName: "Анна-Мария",
      familyName: "Петрова",
      gender: "female",
    })
    expect(parseName("Кузьма Петров-Водкин")).toMatchObject({
      givenName: "Кузьма",
      familyName: "Петров-Водкин",
      gender: "male",
      genderConfidence: "high",
    })
  })

  it("leaves the gender of a hyphenated name unknown when its parts contradict each other", () => {
    expect(parseName("Елена Петров-Иванова")).toMatchObject({
      givenName: "Елена",
      familyName: "Петров-Иванова",
      gender: null,
    })
    expect(parseName("Анна-Иван Петрова")).toMatchObject({
      givenName: "Анна-Иван",
      familyName: "Петрова",
      gender: null,
    })
  })

  it("takes the gender of a hyphenated family name from a part when its ending has none", () => {
    expect(parseName("Соколов-Митрич И.")).toMatchObject({
      familyName: "Соколов-Митрич",
      gender: "male",
    })
  })

  it("leaves the gender unknown when the parts contradict each other", () => {
    expect(parseName("Никита Петрова")).toMatchObject({
      givenName: "Никита",
      familyName: "Петрова",
      gender: null,
    })
  })

  it("leaves the parts unknown when the name order is ambiguous", () => {
    // Both words are given names with a family name suffix.
    expect(parseName("Марина Галина")).toMatchObject({
      givenName: null,
      familyName: null,
      gender: "female",
    })
  })

  it("ignores unknown words without a family name form", () => {
    expect(parseName("Тест")).toMatchObject({ givenName: null, familyName: null, gender: null })
  })
})
