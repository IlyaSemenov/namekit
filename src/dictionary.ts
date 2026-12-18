import type { Gender } from "./locale"

/** Dictionary keys of given names by gender, each list separated by `|`, as the dictionary build script generates them. */
export interface GivenNameLists {
  male: string
  female: string
  /** Names common for both genders, such as diminutives shared by male and female full names. */
  unisex: string
}

/** Builds a lookup from a given-name key to its gender, or to `null` for a unisex name. */
export function createGivenNameDictionary(
  lists: GivenNameLists,
): ReadonlyMap<string, Gender | null> {
  const dictionary = new Map<string, Gender | null>()
  for (const [gender, list] of [
    ["male", lists.male],
    ["female", lists.female],
    [null, lists.unisex],
  ] as const) {
    for (const key of list.split("|")) {
      if (key) dictionary.set(key, gender)
    }
  }
  return dictionary
}
