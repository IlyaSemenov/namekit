import { describe, expect, it } from "bun:test"

import { createVariantDictionary } from "./variant-dictionary"
import { createVariantLookup, type NameVariants } from "./variants"

const toKey = (name: string) => name.toLowerCase()
const none: NameVariants = { fullNames: [], shortForms: [], spellings: [] }

describe("createVariantLookup", () => {
  it("returns the variants of a name", () => {
    const { getVariants } = createVariantLookup([createVariantDictionary("John=Jon:Jack", toKey)])
    expect(getVariants("John")).toEqual({ ...none, shortForms: ["Jack"], spellings: ["Jon"] })
    expect(getVariants("Jack")).toEqual({ ...none, fullNames: ["John"] })
  })

  it("combines dictionaries in their order without repeating a variant", () => {
    const { getVariants } = createVariantLookup([
      createVariantDictionary("Alexander:Alex,Sandy", toKey),
      createVariantDictionary("Alexander:Sascha,Alex", toKey),
    ])
    expect(getVariants("Alexander").shortForms).toEqual(["Alex", "Sandy", "Sascha"])
  })

  it("normalizes whitespace, Unicode, and hyphens before the dictionaries", () => {
    const names: string[] = []
    const { getVariants } = createVariantLookup([
      {
        getVariants(name) {
          names.push(name)
          return none
        },
      },
    ])
    getVariants(" Jose\u0301 ")
    getVariants("Mary\u2011Ann")
    expect(names).toEqual(["Jos\u00E9", "Mary-Ann"])
  })

  it("returns lists that a caller can change without affecting later results", () => {
    const { getVariants } = createVariantLookup([createVariantDictionary("John:Jack", toKey)])
    getVariants("John").shortForms.push("Ivan")
    getVariants("Unknown").shortForms.push("Ivan")
    expect(getVariants("John").shortForms).toEqual(["Jack"])
    expect(getVariants("Unknown")).toEqual(none)
  })
})
