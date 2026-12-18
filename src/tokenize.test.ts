import { describe, expect, it } from "bun:test"

import { normalizeHyphens, tokenizeName } from "./tokenize"

function getTexts(input: string) {
  return tokenizeName(input)?.tokens.map(token => token.text) ?? null
}

describe("tokenizeName", () => {
  it("splits words by whitespace", () => {
    expect(tokenizeName("Анна  Петрова")).toEqual({
      tokens: [
        { text: "Анна", initial: false },
        { text: "Петрова", initial: false },
      ],
      comma: null,
    })
  })

  it("trims and collapses any whitespace", () => {
    expect(getTexts(" \tJohn \n  Smith ")).toEqual(["John", "Smith"])
  })

  it("keeps hyphens and apostrophes inside words", () => {
    expect(getTexts("Анна-Мария O'Brien")).toEqual(["Анна-Мария", "O'Brien"])
  })

  it("keeps Unicode hyphens inside words", () => {
    expect(getTexts("Анна\u2010Мария Jean\u2011Pierre")).toEqual([
      "Анна\u2010Мария",
      "Jean\u2011Pierre",
    ])
  })

  it("records the position of a comma", () => {
    expect(tokenizeName("Smith, John Michael")?.comma).toBe(1)
    expect(tokenizeName("Smith ,John")?.comma).toBe(1)
  })

  it("recognizes initials with and without periods", () => {
    expect(tokenizeName("J R Smith")?.tokens.map(token => token.initial)).toEqual([
      true,
      true,
      false,
    ])
    expect(tokenizeName("J. Smith")?.tokens[0]).toEqual({ text: "J.", initial: true })
  })

  it("splits glued initials", () => {
    expect(getTexts("Иванов И.И.")).toEqual(["Иванов", "И.", "И."])
    expect(getTexts("И.И.Иванов")).toEqual(["И.", "И.", "Иванов"])
  })

  it("normalizes to NFC", () => {
    const decomposed = "Йоган".normalize("NFD")
    expect(getTexts(decomposed)).toEqual(["Йоган".normalize("NFC")])
  })

  it("keeps combining marks after a letter", () => {
    // `x̧` has no precomposed form, so NFC keeps its combining cedilla.
    expect(getTexts("Anx\u0327o")).toEqual(["Anx\u0327o"])
  })

  it("returns null for empty input", () => {
    expect(tokenizeName("")).toBeNull()
    expect(tokenizeName("   ")).toBeNull()
    expect(tokenizeName(",")).toBeNull()
  })

  it("returns null for input that is not a plain personal name", () => {
    expect(tokenizeName("john.smith@example.com")).toBeNull()
    expect(tokenizeName("user42")).toBeNull()
    expect(tokenizeName("John Smith Jr.")).toBeNull()
    expect(tokenizeName("Smith, John, Jr")).toBeNull()
    expect(tokenizeName("Smith,")).toBeNull()
    expect(tokenizeName("Анна -Петрова")).toBeNull()
    expect(tokenizeName("John \u0301")).toBeNull()
    expect(tokenizeName("Анна-\u0301")).toBeNull()
    // Dashes and the soft hyphen are not hyphens of a name, and a hyphen must join two letters.
    expect(tokenizeName("Анна\u2012Мария")).toBeNull()
    expect(tokenizeName("Анна\u2013Мария")).toBeNull()
    expect(tokenizeName("Анна\u00adМария")).toBeNull()
    expect(tokenizeName("\u2011Анна")).toBeNull()
    expect(tokenizeName("Анна\u2011")).toBeNull()
    expect(tokenizeName("Анна\u2010\u2011Мария")).toBeNull()
  })
})

describe("normalizeHyphens", () => {
  it("writes each hyphen as a hyphen-minus", () => {
    expect(normalizeHyphens("Анна\u2010Мария-Луиза\u2011Петра")).toBe("Анна-Мария-Луиза-Петра")
  })
})
