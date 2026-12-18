import { describe, expect, it } from "bun:test"

import type { Sample } from "../../lib/evaluation"

import { evaluation } from "./evaluation"

const withPatronymic: Sample = {
  name: "Анна Сергеевна Петрова",
  givenName: "Анна",
  familyName: "Петрова",
  gender: "female",
}
const withoutPatronymic: Sample = {
  name: "Иван  Петров",
  givenName: "Иван",
  familyName: "Петров",
  gender: "male",
}

function writeNames(sample: Sample) {
  return Object.fromEntries(
    Object.entries(evaluation.forms).map(([form, write]) => [form, write(sample)?.name ?? null]),
  )
}

describe("evaluation", () => {
  it("writes a name with a patronymic in each form", () => {
    expect(writeNames(withPatronymic)).toEqual({
      "given name": "Анна",
      "given name, family name": "Анна Петрова",
      "family name, given name": "Петрова Анна",
      "given name, patronymic, family name": "Анна Сергеевна Петрова",
      "family name, given name, patronymic": "Петрова Анна Сергеевна",
      "given name, patronymic": "Анна Сергеевна",
      "family name, initials": "Петрова А. С.",
    })
  })

  it("expects only the family name and gender for initials", () => {
    expect(evaluation.forms["family name, initials"]!(withPatronymic)).toEqual({
      name: "Петрова А. С.",
      givenName: null,
      familyName: "Петрова",
      patronymic: null,
      gender: "female",
    })
  })

  it("skips the forms with a patronymic for a name without one", () => {
    expect(writeNames(withoutPatronymic)).toEqual({
      "given name": "Иван",
      "given name, family name": "Иван Петров",
      "family name, given name": "Петров Иван",
      "given name, patronymic, family name": null,
      "family name, given name, patronymic": null,
      "given name, patronymic": null,
      "family name, initials": "Петров И.",
    })
  })

  it.each([
    { givenName: "Иван", patronymic: "Сергеевич", familyName: "Петров", gender: "male" },
    { givenName: "Анна", patronymic: "Сергеевна", familyName: "Петрова", gender: "female" },
    { givenName: "Анна", patronymic: "Ильинична", familyName: "Петрова", gender: "female" },
  ] as const)(
    "takes $patronymic for a patronymic",
    ({ givenName, patronymic, familyName, gender }) => {
      const sample: Sample = {
        name: `${givenName} ${patronymic} ${familyName}`,
        givenName,
        familyName,
        gender,
      }
      expect(evaluation.forms["given name, patronymic"]!(sample)).toEqual({
        name: `${givenName} ${patronymic}`,
        givenName,
        familyName: null,
        patronymic,
        gender,
      })
    },
  )

  it.each(["Роберт", "Марина"])("does not take the second given name %s for a patronymic", name => {
    const sample = { ...withPatronymic, name: `Анна ${name} Петрова` }
    expect(evaluation.forms["given name, patronymic"]!(sample)).toBeNull()
  })
})
