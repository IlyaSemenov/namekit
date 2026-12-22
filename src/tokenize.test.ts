import { describe, expect, it } from "bun:test"

import { normalizeHyphens, tokenizeName } from "./tokenize"

function tokenize(input: string) {
  return tokenizeName(input, chunk => ["Jr", "Jr.", "III"].includes(chunk))
}

function getTexts(input: string) {
  return tokenize(input)?.tokens.map(token => token.text) ?? null
}

describe("tokenizeName", () => {
  it("splits words by whitespace", () => {
    expect(tokenize("Анна  Петрова")).toEqual({
      tokens: [
        { text: "Анна", initial: false },
        { text: "Петрова", initial: false },
      ],
      comma: null,
      suffix: null,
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
    expect(tokenize("Smith, John Michael")?.comma).toBe(1)
    expect(tokenize("Smith ,John")?.comma).toBe(1)
  })

  it("recognizes initials with and without periods", () => {
    expect(tokenize("J R Smith")?.tokens.map(token => token.initial)).toEqual([true, true, false])
    expect(tokenize("J. Smith")?.tokens[0]).toEqual({ text: "J.", initial: true })
  })

  it("splits glued initials", () => {
    expect(getTexts("Иванов И.И.")).toEqual(["Иванов", "И.", "И."])
    expect(getTexts("И.И.Иванов")).toEqual(["И.", "И.", "Иванов"])
  })

  describe("generational suffix", () => {
    it("is taken off the end of the name", () => {
      expect(tokenize("John Smith Jr.")).toEqual({
        tokens: [
          { text: "John", initial: false },
          { text: "Smith", initial: false },
        ],
        comma: null,
        suffix: "Jr.",
      })
      expect(tokenize("Smith, John III")).toMatchObject({ comma: 1, suffix: "III" })
    })

    it("can be set off by commas, which do not count", () => {
      expect(tokenize("John Smith, Jr.")).toMatchObject({ comma: null, suffix: "Jr." })
      expect(tokenize("Smith, John, Jr.")).toMatchObject({ comma: 1, suffix: "Jr." })
      expect(tokenize("Smith, Jr., John")).toMatchObject({ comma: 1, suffix: "Jr." })
    })

    it("can follow the family name before a comma", () => {
      expect(tokenize("Smith Jr., John")).toMatchObject({ comma: 1, suffix: "Jr." })
    })

    it("needs a word before it", () => {
      expect(tokenize("III")).toMatchObject({
        tokens: [{ text: "III", initial: false }],
        suffix: null,
      })
      expect(tokenize("Jr.")).toBeNull()
      expect(tokenize(", Jr.")).toBeNull()
      expect(tokenize(", Jr., John")).toBeNull()
    })

    it("cannot occur with another suffix", () => {
      expect(tokenize("John Smith Jr III")).toBeNull()
      expect(tokenize("John Smith Jr., III")).toBeNull()
      expect(tokenize("Smith Jr., John III")).toBeNull()
    })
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
    expect(tokenize("")).toBeNull()
    expect(tokenize("   ")).toBeNull()
    expect(tokenize(",")).toBeNull()
  })

  it("returns null for input that is not a plain personal name", () => {
    expect(tokenize("john.smith@example.com")).toBeNull()
    expect(tokenize("user42")).toBeNull()
    expect(tokenize("Dr. John Smith")).toBeNull()
    expect(tokenize("John Jr. Smith")).toBeNull()
    expect(tokenize("Smith, John, Michael")).toBeNull()
    expect(tokenize("Smith,")).toBeNull()
    expect(tokenize("Smith,, Jr.")).toBeNull()
    expect(tokenize("Анна -Петрова")).toBeNull()
    expect(tokenize("John \u0301")).toBeNull()
    expect(tokenize("Анна-\u0301")).toBeNull()
    // Dashes and the soft hyphen are not hyphens of a name, and a hyphen must join two letters.
    expect(tokenize("Анна\u2012Мария")).toBeNull()
    expect(tokenize("Анна\u2013Мария")).toBeNull()
    expect(tokenize("Анна\u00adМария")).toBeNull()
    expect(tokenize("\u2011Анна")).toBeNull()
    expect(tokenize("Анна\u2011")).toBeNull()
    expect(tokenize("Анна\u2010\u2011Мария")).toBeNull()
  })
})

describe("normalizeHyphens", () => {
  it("writes each hyphen as a hyphen-minus", () => {
    expect(normalizeHyphens("Анна\u2010Мария-Луиза\u2011Петра")).toBe("Анна-Мария-Луиза-Петра")
  })
})
