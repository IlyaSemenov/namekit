import { describe, expect, it } from "bun:test"

import { createParser } from "namekit"
import { en, ru } from "namekit/locales"

const { parseName } = createParser([ru, en])

const seed = 20261218
const alphabet = [
  ..."АаЁёИиНнОоВвЕеСсТтЬьЙй",
  ..."AaBbJjOoHhNnSsMmÉé",
  ..."  \t\n.,-'’@0123456789()",
  "́",
  " ",
  "😀",
  "\ud800",
]

/** Returns a deterministic pseudo-random number generator (mulberry32) for the seed. */
function createRandom(state: number) {
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

describe("parseName", () => {
  it(`returns a result for any string (seed ${seed})`, () => {
    const random = createRandom(seed)
    for (let index = 0; index < 5000; index++) {
      const length = Math.floor(random() * 30)
      const input = Array.from(
        { length },
        () => alphabet[Math.floor(random() * alphabet.length)],
      ).join("")
      const parsed = parseName(input)
      for (const part of [
        parsed.givenName,
        parsed.familyName,
        parsed.middleName,
        parsed.patronymic,
        parsed.suffix,
      ]) {
        // A part keeps the spelling of its words; whitespace between them collapses to a space.
        for (const word of part?.split(" ") ?? []) expect(input.normalize("NFC")).toContain(word)
      }
      if (parsed.gender === null) expect(parsed.genderConfidence).toBeNull()
    }
  })

  it("handles long input", () => {
    expect(parseName("Анна ".repeat(100_000)).givenName).toBeNull()
  })
})
