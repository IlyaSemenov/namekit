import type { NameVariants, VariantDictionary } from "./variants"

/**
 * Builds a dictionary of name variants from an encoded list, as the dictionary build script generates it.
 *
 * The entries are separated by `|`, from the most to the least common name, and each holds a name, its other spellings after `=`, and its short forms after `:`, such as `Stephen=Steven:Steve,Stevie`.
 * The full names of a short form follow from the entries, in their order.
 */
export function createVariantDictionary(
  list: string,
  toKey: (name: string) => string,
): VariantDictionary {
  const dictionary = new Map<string, NameVariants>()
  const getOrCreate = (name: string): NameVariants => {
    const key = toKey(name)
    let variants = dictionary.get(key)
    if (!variants) {
      variants = { fullNames: [], shortForms: [], spellings: [] }
      dictionary.set(key, variants)
    }
    return variants
  }
  for (const entry of list.split("|")) {
    const [names = "", shortForms] = entry.split(":")
    const [name = "", spellings] = names.split("=")
    const variants = getOrCreate(name)
    if (spellings) variants.spellings = spellings.split(",")
    if (shortForms) {
      variants.shortForms = shortForms.split(",")
      for (const shortForm of variants.shortForms) getOrCreate(shortForm).fullNames.push(name)
    }
  }
  return {
    getVariants(name) {
      const variants = dictionary.get(toKey(name))
      // Copy the lists so that callers cannot change the shared dictionary.
      return {
        fullNames: [...(variants?.fullNames ?? [])],
        shortForms: [...(variants?.shortForms ?? [])],
        spellings: [...(variants?.spellings ?? [])],
      }
    },
  }
}
