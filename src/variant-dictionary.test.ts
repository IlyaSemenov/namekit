import { describe, expect, it } from "bun:test"

import { createVariantDictionary } from "./variant-dictionary"

const toKey = (name: string) => name.toLowerCase()

describe("createVariantDictionary", () => {
  it("reads spellings and short forms, and derives full names in the order of the entries", () => {
    const { getVariants } = createVariantDictionary(
      "Steven=Stephen:Steve|Stephen=Steven:Steve|Zoe=Zoey",
      toKey,
    )
    expect(getVariants("steven")).toEqual({
      fullNames: [],
      shortForms: ["Steve"],
      spellings: ["Stephen"],
    })
    expect(getVariants("Steve")).toEqual({
      fullNames: ["Steven", "Stephen"],
      shortForms: [],
      spellings: [],
    })
    expect(getVariants("Zoe")).toEqual({ fullNames: [], shortForms: [], spellings: ["Zoey"] })
  })

  it("returns lists that a caller can change without affecting later results", () => {
    const { getVariants } = createVariantDictionary("John=Jon:Jack", toKey)
    getVariants("Jack").fullNames.pop()
    getVariants("John").shortForms.pop()
    getVariants("John").spellings.pop()
    expect(getVariants("Jack").fullNames).toEqual(["John"])
    expect(getVariants("John")).toEqual({ fullNames: [], shortForms: ["Jack"], spellings: ["Jon"] })
  })
})
