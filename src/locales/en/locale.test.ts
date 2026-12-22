import { describe, expect, it } from "bun:test"

import { createParser } from "../../parser"

import { en } from "./locale"

const { parseName } = createParser([en])

describe("en", () => {
  it("reads the given name first", () => {
    expect(parseName("Mary Johnson")).toMatchObject({
      givenName: "Mary",
      familyName: "Johnson",
      gender: "female",
      genderConfidence: "medium",
    })
    // `Wilson` is also a given name, but English names start with the given name.
    expect(parseName("Wilson Harris")).toMatchObject({ givenName: "Wilson", familyName: "Harris" })
  })

  it("reads the family name first only before a comma", () => {
    expect(parseName("Smith, John Michael")).toMatchObject({
      givenName: "John",
      middleName: "Michael",
      familyName: "Smith",
    })
    expect(parseName("Smith John")).toMatchObject({ givenName: null, familyName: null })
  })

  it("reads several middle names", () => {
    expect(parseName("John Ronald Reuel Tolkien")).toMatchObject({
      givenName: "John",
      middleName: "Ronald Reuel",
      familyName: "Tolkien",
    })
    expect(parseName("John Ronald \t Reuel Tolkien").middleName).toBe("Ronald Reuel")
  })

  it("leaves the gender of unisex names unknown", () => {
    for (const name of ["Alex", "Sammy", "Taylor", "Jordan", "Robin", "Andrea"]) {
      expect(parseName(name)).toMatchObject({ givenName: name, gender: null })
    }
  })

  it("recognizes Ilya as a male given name", () => {
    expect(parseName("Ilya Semenov")).toMatchObject({ givenName: "Ilya", gender: "male" })
  })

  it("recognizes short forms that people rarely get at birth", () => {
    expect(parseName("Jen Smith")).toMatchObject({
      givenName: "Jen",
      familyName: "Smith",
      gender: "female",
    })
    expect(parseName("Smith, Zach")).toMatchObject({
      givenName: "Zach",
      familyName: "Smith",
      gender: "male",
    })
    // Short for `Melvin` and `Melissa`.
    expect(parseName("Mel Smith")).toMatchObject({ givenName: "Mel", gender: null })
  })

  it("leaves Del unrecognized, as in the family name Del Toro", () => {
    // `Del` is also a short form of `Delbert`.
    expect(parseName("Del Toro")).toMatchObject({ givenName: null, familyName: null })
  })

  it("matches names regardless of case and diacritics", () => {
    expect(parseName("JOHN")).toMatchObject({ givenName: "JOHN", gender: "male" })
    expect(parseName("José García")).toMatchObject({
      givenName: "José",
      familyName: "García",
      gender: "male",
    })
  })

  it("reads hyphenated and apostrophized names", () => {
    expect(parseName("Mary-Jane O'Brien")).toMatchObject({
      givenName: "Mary-Jane",
      familyName: "O'Brien",
      gender: "female",
    })
  })

  it("keeps the gender of a hyphenated given name that the dictionary knows whole", () => {
    expect(parseName("Eli-Anna Smith")).toMatchObject({ givenName: "Eli-Anna", gender: "female" })
  })

  it("reads initials", () => {
    expect(parseName("J. Smith")).toMatchObject({
      givenName: null,
      familyName: "Smith",
      gender: null,
    })
    expect(parseName("John F. Kennedy")).toMatchObject({
      givenName: "John",
      middleName: null,
      familyName: "Kennedy",
      gender: "male",
    })
    // A middle initial establishes the name order even when the given name is unknown.
    expect(parseName("Qwerty J. Smith")).toMatchObject({
      givenName: "Qwerty",
      familyName: "Smith",
      gender: null,
    })
  })

  it("reads generational suffixes", () => {
    for (const suffix of ["Jr.", "Jr", "Jnr", "Sr.", "Snr", "II", "III", "IV"]) {
      expect(parseName(`John Smith ${suffix}`)).toMatchObject({
        givenName: "John",
        familyName: "Smith",
        middleName: null,
        suffix,
      })
    }
    // `V` cannot be told from an initial.
    expect(parseName("John Smith V")).toMatchObject({ familyName: null, suffix: null })
  })

  it("ignores unknown words", () => {
    expect(parseName("admin")).toMatchObject({ givenName: null, gender: null })
    expect(parseName("Qwerty Zyx")).toMatchObject({ givenName: null, familyName: null })
  })

  it("ignores placeholders of unnamed children in the source data", () => {
    for (const name of ["Unknown User", "Baby", "Infant Smith"]) {
      expect(parseName(name)).toMatchObject({ givenName: null, familyName: null })
    }
  })
})
