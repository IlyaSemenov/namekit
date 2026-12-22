import { normalizeHyphens } from "./tokenize"

/** Full names, short forms, and other spellings of a given name. */
export interface NameVariants {
  /** The full names that the name is a short form of, such as `William` for `Bill`. */
  fullNames: string[]
  /** The short forms of the name, such as `Bill` for `William`. */
  shortForms: string[]
  /** Other spellings of the name, such as `Steven` for `Stephen` or `Софья` for `София`. */
  spellings: string[]
}

/** The name variants of one language, which `createVariantLookup` combines with those of other languages. */
export interface VariantDictionary {
  /**
   * Returns the variants of a given name, each list from the most to the least common, with empty lists for an unknown name.
   *
   * The lookup passes the name as written, without surrounding whitespace, in NFC and with each hyphen written as `-`; the dictionary normalizes its case and spelling itself.
   */
  getVariants(name: string): NameVariants
}

/** A lookup for given-name variants. */
export interface VariantLookup {
  /**
   * Returns the full names, short forms, and other spellings of a given name, with empty lists for an unknown name.
   *
   * Ignores the case of the name, and returns only direct relations: `Bill` gives `William`, but not `Will`, another short form of `William`.
   *
   * @example
   * getVariants("Bert").fullNames // ["Robert", "Albert", …]
   */
  getVariants(givenName: string): NameVariants
}

/**
 * Creates a lookup of given-name variants from one or more dictionaries, such as `enVariants`.
 *
 * When several dictionaries know a name, their variants follow in the order of the dictionaries.
 *
 * @example
 * const { getVariants } = createVariantLookup([enVariants])
 */
export function createVariantLookup(dictionaries: readonly VariantDictionary[]): VariantLookup {
  return {
    getVariants(givenName) {
      const name = normalizeHyphens(givenName.normalize("NFC").trim())
      const found = dictionaries.map(dictionary => dictionary.getVariants(name))
      const merge = (relation: keyof NameVariants) => [
        ...new Set(found.flatMap(variants => variants[relation])),
      ]
      return {
        fullNames: merge("fullNames"),
        shortForms: merge("shortForms"),
        spellings: merge("spellings"),
      }
    },
  }
}
