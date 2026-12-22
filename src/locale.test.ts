import { describe, expect, it } from "bun:test"

import { defineLocale } from "./locale"

function define(patterns: string[]) {
  return defineLocale({ script: /\p{Script=Latin}/u, patterns, analyzeWord: () => ({}) })
}

function defineSuffix(suffix: string) {
  return defineLocale({
    script: /\p{Script=Latin}/u,
    patterns: ["G"],
    suffixes: [suffix],
    analyzeWord: () => ({}),
  })
}

describe("defineLocale", () => {
  it("returns the locale", () => {
    const locale = {
      script: /\p{Script=Latin}/u,
      patterns: ["G", "GMMF", "F,GM"],
      suffixes: ["jr", "iii"],
      analyzeWord: () => ({}),
    }
    expect(defineLocale(locale)).toBe(locale)
  })

  it.each([/\p{Script=Latin}/gu, /\p{Script=Latin}/uy])("rejects the script %p", script => {
    expect(() => defineLocale({ script, patterns: ["G"], analyzeWord: () => ({}) })).toThrow(
      "the g or y flag",
    )
  })

  it.each([
    ["", "no roles"],
    ["GX", 'unknown role "X"'],
    ["gf", 'unknown role "g"'],
    ["G F", 'unknown role " "'],
    ["F,G,M", "more than one comma"],
    [",G", "no roles before or after the comma"],
    ["F,", "no roles before or after the comma"],
    ["GFG", "more than one G"],
    ["GFF", "more than one F"],
    ["GPP", "more than one P"],
  ])("rejects the pattern %j", (pattern, reason) => {
    expect(() => define([pattern])).toThrow(reason)
  })

  it.each(["", "Jr", "jr.", "the third", "3rd"])("rejects the suffix %j", suffix => {
    expect(() => defineSuffix(suffix)).toThrow("Invalid locale suffix")
  })

  it("reports the NFC requirement for a decomposed suffix", () => {
    expect(() => defineSuffix("ju\u0301nior")).toThrow("in NFC")
    expect(() => defineSuffix("j\u00fanior")).not.toThrow()
  })
})
