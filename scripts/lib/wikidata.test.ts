import { describe, expect, it } from "bun:test"

import { parseWikidataResult } from "./wikidata"

const columns = ["item", "name"]

describe("parseWikidataResult", () => {
  it("returns the rows without the header", () => {
    expect(
      parseWikidataResult(
        'item,name\r\nhttp://www.wikidata.org/entity/Q1,Анна\r\nhttp://www.wikidata.org/entity/Q2,"Smith, ""Jr"""\r\n',
        columns,
      ),
    ).toEqual([
      ["http://www.wikidata.org/entity/Q1", "Анна"],
      ["http://www.wikidata.org/entity/Q2", 'Smith, "Jr"'],
    ])
  })

  it("returns no rows for an empty result when it is allowed", () => {
    expect(parseWikidataResult("item,name\n", columns, { allowEmpty: true })).toEqual([])
  })

  it.each([
    ["", "no header"],
    ["java.util.concurrent.TimeoutException", "no header"],
    ["item,label\nQ1,Анна", "no header"],
    ["item,name\n", "no rows"],
    ["item,name\nQ1,Анна\nQ2", "malformed rows"],
  ])("throws for the result %j", (text, reason) => {
    expect(() => parseWikidataResult(text, columns)).toThrow(reason)
  })
})
