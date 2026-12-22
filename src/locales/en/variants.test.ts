import { describe, expect, it } from "bun:test"

import { createVariantLookup } from "../../variants"

import { enVariants } from "./variants"

const { getVariants } = createVariantLookup([enVariants])

describe("enVariants", () => {
  it.each([
    ["William", ["Bill", "Will", "Billy"]],
    ["John", ["Johnny", "Jack"]],
    ["Robert", ["Bob", "Rob", "Bobby"]],
    ["Michael", ["Mike"]],
    ["Elizabeth", ["Liz", "Beth", "Betty"]],
  ])("returns the short forms of %s, the most common first", (name, shortForms) => {
    expect(getVariants(name).shortForms.slice(0, shortForms.length)).toEqual(shortForms)
  })

  it.each([
    ["Bill", ["William"]],
    ["Bert", ["Robert", "Albert", "Herbert"]],
    ["Alex", ["Alexander", "Alexandra"]],
    ["Chris", ["Christopher", "Christina"]],
    ["Jenni", ["Jennifer"]],
    ["Katy", ["Katherine", "Kathleen"]],
  ])("returns the full names of %s", (name, fullNames) => {
    expect(getVariants(name).fullNames).toEqual(expect.arrayContaining(fullNames))
  })

  it("orders full names by frequency across their spellings", () => {
    // `Kristofer` is a spelling of the most common full name, but rarer than other full names.
    const names = ["Christopher", "Christine", "Kristofer"]
    expect(getVariants("Chris").fullNames.filter(name => names.includes(name))).toEqual(names)
  })

  it.each([
    ["John", "Jon"],
    ["Steven", "Stephen"],
    ["Catherine", "Katherine"],
    ["Vicki", "Vicky"],
    ["Lexi", "Lexie"],
  ])("relates the spellings %s and %s", (name, spelling) => {
    expect(getVariants(name).spellings).toContain(spelling)
    expect(getVariants(spelling).spellings).toContain(name)
  })

  it.each([
    ["William", ["Wilma", "Wilhelmina"]],
    ["John", ["Jane", "Joan", "Ivan", "Hans", "Nathan"]],
    ["Robert", ["Roberta", "Albert", "Herbert"]],
    ["Carl", ["Charlotte", "Caroline"]],
    ["Michael", ["Michelle"]],
    ["Bill", ["Will", "Billy"]],
    ["Lexi", ["Alex", "Allie"]],
    ["Alexandra", ["Alexandria"]],
  ])("does not relate %s to names that are not its variants", (name, others) => {
    const { fullNames, shortForms, spellings } = getVariants(name)
    const variants = [...fullNames, ...shortForms, ...spellings]
    expect(variants.filter(variant => others.includes(variant))).toEqual([])
  })

  it("matches names regardless of case and diacritics", () => {
    expect(getVariants("wILLIAM")).toEqual(getVariants("William"))
    expect(getVariants("José").shortForms).toEqual(["Pepe"])
  })

  it("returns empty lists for an unknown name", () => {
    for (const name of ["Qwerty", "", "constructor"]) {
      expect(getVariants(name)).toEqual({ fullNames: [], shortForms: [], spellings: [] })
    }
  })
})
