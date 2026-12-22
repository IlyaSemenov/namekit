/** The gender of a name in dictionary sources: male, female, or unisex. */
export type GenderCode = "m" | "f" | "u"

/** The sources of the given-name dictionary of a locale, which `scripts/locales/<locale>/dictionary.ts` exports as `dictionary`. */
export interface DictionarySource {
  /** Names the sources in the header of the generated module. */
  description: string
  /** Returns the dictionary key of a name, as the locale normalizes words. */
  toKey(name: string): string
  /**
   * Returns the names of the sources by key.
   *
   * With `refresh`, updates the committed snapshots of online sources before reading them.
   */
  loadNames(options: { refresh: boolean }): Promise<Map<string, GenderCode>>
  /**
   * Returns how common the given full names and spellings are, by key, to order the name variants; required for a locale with `curated-variants.txt`.
   *
   * The result can also have other names.
   * With `refresh`, updates the committed snapshots of online sources before reading them.
   */
  loadFrequencies?(
    names: readonly string[],
    options: { refresh: boolean },
  ): Promise<ReadonlyMap<string, number>>
}

/** Adds a name to a dictionary; a key that gets several genders becomes unisex. */
export function addName(names: Map<string, GenderCode>, key: string, gender: GenderCode) {
  const current = names.get(key)
  names.set(key, current === undefined || current === gender ? gender : "u")
}
