import { describe, expect, it } from "bun:test"

import { createVariantLookup } from "../../variants"

import { ruVariants } from "./variants"

const { getVariants } = createVariantLookup([ruVariants])

describe("ruVariants", () => {
  it.each([
    ["Александр", ["Саша", "Саня", "Шура"]],
    ["Мария", ["Маша", "Маруся"]],
    ["Владимир", ["Вова", "Володя"]],
    ["Вадим", ["Вадик", "Дима"]],
  ])("returns the short forms of %s, the most common first", (name, shortForms) => {
    expect(getVariants(name).shortForms.slice(0, shortForms.length)).toEqual(shortForms)
  })

  it.each([
    ["Саша", ["Александр", "Александра"]],
    ["Женя", ["Евгений", "Евгения"]],
    ["Дима", ["Дмитрий", "Вадим", "Димитрий"]],
    ["Лёня", ["Леонид", "Леонтий"]],
    ["Соня", ["Софья", "София"]],
  ])("returns the full names of %s, the most common first", (name, fullNames) => {
    expect(getVariants(name).fullNames).toEqual(fullNames)
  })

  it.each([
    ["Наталья", "Наталия"],
    ["Софья", "София"],
    ["Даниил", "Данила"],
    ["Екатерина", "Катерина"],
  ])("relates the spellings %s and %s", (name, spelling) => {
    expect(getVariants(name).spellings).toContain(spelling)
    expect(getVariants(spelling).spellings).toContain(name)
  })

  it.each([
    ["Александр", ["Александра", "Алексей"]],
    ["Влад", ["Владимир", "Слава"]],
    ["Ася", ["Анна"]],
    ["Саша", ["Сашка", "Сашенька", "Шура"]],
  ])("does not relate %s to names that are not its variants", (name, others) => {
    const { fullNames, shortForms, spellings } = getVariants(name)
    const variants = [...fullNames, ...shortForms, ...spellings]
    expect(variants.filter(variant => others.includes(variant))).toEqual([])
  })

  it("matches names regardless of case and of `ё` spelled as `е`, and returns names with `ё`", () => {
    expect(getVariants("ПЕТР")).toEqual(getVariants("Пётр"))
    expect(getVariants("Леша").fullNames).toEqual(["Алексей"])
    expect(getVariants("Семен").shortForms).toEqual(["Сёма", "Сеня"])
    expect(getVariants("петя").fullNames).toEqual(["Пётр"])
  })

  it("returns empty lists for an unknown name", () => {
    expect(getVariants("Йцукен")).toEqual({ fullNames: [], shortForms: [], spellings: [] })
  })
})
