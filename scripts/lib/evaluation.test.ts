import { describe, expect, it } from "bun:test"

import type { ParsedName } from "../../src/index"

import { type EvaluationCase, scoreForm } from "./evaluation"

const nothing: ParsedName = {
  givenName: null,
  familyName: null,
  middleName: null,
  patronymic: null,
  suffix: null,
  gender: null,
  genderConfidence: null,
}

function createCase(name: string, parts: Partial<EvaluationCase> = {}): EvaluationCase {
  return { name, givenName: null, familyName: null, patronymic: null, gender: "male", ...parts }
}

function createParseName(results: Record<string, Partial<ParsedName>>) {
  return (input: string): ParsedName => ({ ...nothing, ...results[input] })
}

describe("scoreForm", () => {
  it("counts the names with a part, the parts found, and the correct ones", () => {
    const score = scoreForm(
      [
        createCase("1", { patronymic: "Сергеевич" }),
        createCase("2", { patronymic: "Петрович" }),
        createCase("3"),
      ],
      createParseName({ 1: { patronymic: "Сергеевич" }, 3: { patronymic: "Бабич" } }),
    )
    expect(score.parts.patronymic).toEqual({ expected: 2, foundExpected: 1, found: 2, correct: 1 })
  })

  it("counts a wrong part found in a name that has one as found", () => {
    const score = scoreForm(
      [createCase("1", { givenName: "Иван" })],
      createParseName({ 1: { givenName: "Петров" } }),
    )
    expect(score.parts.givenName).toEqual({ expected: 1, foundExpected: 1, found: 1, correct: 0 })
  })

  it("counts the gender of any confidence and of each confidence", () => {
    const score = scoreForm(
      [createCase("1"), createCase("2"), createCase("3"), createCase("4")],
      createParseName({
        1: { gender: "male", genderConfidence: "high" },
        2: { gender: "female", genderConfidence: "medium" },
        3: { gender: "male", genderConfidence: "medium" },
      }),
    )
    expect(score.gender).toEqual({
      any: { found: 3, correct: 2 },
      high: { found: 1, correct: 1 },
      medium: { found: 2, correct: 1 },
    })
  })

  it("counts the names in which nothing is found", () => {
    const score = scoreForm(
      [createCase("1"), createCase("2"), createCase("3")],
      createParseName({
        2: { familyName: "Петров" },
        3: { gender: "male", genderConfidence: "medium" },
      }),
    )
    expect(score.empty).toBe(1)
  })

  it("counts nothing for no cases", () => {
    const score = scoreForm([], createParseName({}))
    expect(score.cases).toBe(0)
    expect(score.parts.givenName).toEqual({ expected: 0, foundExpected: 0, found: 0, correct: 0 })
    expect(score.gender.any).toEqual({ found: 0, correct: 0 })
  })
})
