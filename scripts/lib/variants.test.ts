import { describe, expect, it } from "bun:test"

import { encodeVariants, parseVariantGroups } from "./variants"

const toKey = (name: string) => name.toLowerCase()

describe("parseVariantGroups", () => {
  it("reads spellings and short forms without comments and blank lines", () => {
    expect(
      parseVariantGroups(
        "# Comment\n\nStephen, Steven: Steve, Stevie\nJohn, Jon # Comment\n",
        toKey,
      ),
    ).toEqual([
      { spellings: ["Stephen", "Steven"], shortForms: ["Steve", "Stevie"] },
      { spellings: ["John", "Jon"], shortForms: [] },
    ])
  })

  it.each([
    ["John", "Invalid line"],
    ["John:", "Invalid line"],
    ["John: Jack: Johnny", "Invalid line"],
    ["John, , Jon", "Invalid line"],
    ["John: Johnny Jack", "Invalid line"],
    ["John: ---", "Invalid line"],
    ["John, Jon, John", "Repeated name"],
    ["John: John", "Repeated name"],
    ["Mckenzie: Kenzie\nMcKenzie: Mac", "written in two ways"],
  ])("throws for %j", (text, reason) => {
    expect(() => parseVariantGroups(text, toKey)).toThrow(reason)
  })
})

describe("encodeVariants", () => {
  const encode = (text: string, frequencies: Record<string, number> = {}) =>
    encodeVariants(parseVariantGroups(text, toKey), new Map(Object.entries(frequencies)), toKey)

  it("orders full names and spellings by frequency and keeps the order of short forms", () => {
    expect(
      encode("Albert: Al, Bert\nStephen, Steven: Steve, Stevie", {
        stephen: 2,
        steven: 3,
        albert: 1,
        stevie: 9,
      }),
    ).toBe("Steven=Stephen:Steve,Stevie|Stephen=Steven:Steve,Stevie|Albert:Al,Bert")
    expect(encode("Alan, Allan, Allen", { alan: 2, allen: 3, allan: 1 })).toBe(
      "Allen=Alan,Allan|Alan=Allen,Allan|Allan=Allen,Alan",
    )
  })

  it("merges the lines of a name", () => {
    expect(encode("John, Jon\nJohn: Johnny", { john: 1 })).toBe("John=Jon:Johnny|Jon=John")
  })

  it.each(["John, Jon\nJohn: Jon", "John: Jon\nJon: John"])(
    "throws for names related in two ways in %j",
    text => {
      expect(() => encode(text)).toThrow("related in two ways")
    },
  )
})
