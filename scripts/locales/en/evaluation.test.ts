import { describe, expect, it } from "bun:test"

import type { Sample } from "../../lib/evaluation"

import { evaluation } from "./evaluation"

const writeCommaForm = evaluation.forms["family name, comma, given name"]!

describe("evaluation", () => {
  it("writes the family name first followed by a comma", () => {
    const sample: Sample = {
      name: "John Michael Smith",
      givenName: "John",
      familyName: "Smith",
      gender: "male",
    }
    expect(writeCommaForm(sample)?.name).toBe("Smith, John Michael")
  })

  it("skips the comma form for a label with words after the family name", () => {
    const sample: Sample = {
      name: "Brendan Sexton III",
      givenName: "Brendan",
      familyName: "Sexton",
      gender: "male",
    }
    expect(writeCommaForm(sample)).toBeNull()
  })
})
