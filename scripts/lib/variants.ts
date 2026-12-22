/** A line of a curated list of name variants: the spellings of one name and the short forms that they share. */
export interface VariantGroup {
  spellings: string[]
  shortForms: string[]
}

/**
 * Parses a curated list of name variants with lines such as `Stephen, Steven: Steve, Stevie`, skipping comments and blank lines.
 *
 * Throws for a line that is malformed, repeats a name, or relates no names, and for a name that is written in two ways, such as `Mckenzie` and `McKenzie`.
 */
export function parseVariantGroups(text: string, toKey: (name: string) => string): VariantGroup[] {
  const writtenNames = new Map<string, string>()
  const groups: VariantGroup[] = []
  for (const line of text.split("\n")) {
    const content = line.replace(/#.*/u, "").trim()
    if (!content) continue
    const lists = content.split(":").map(list => list.split(",").map(name => name.trim()))
    const names = lists.flat()
    // The pattern excludes the separators of `encodeVariants`, and requires a letter first because `toKey` may drop hyphens and apostrophes and leave an empty key.
    if (
      lists.length > 2 ||
      names.length < 2 ||
      names.some(name => !/^\p{L}[\p{L}'-]*$/u.test(name))
    ) {
      throw new Error(`Invalid line of name variants: ${line}`)
    }
    if (new Set(names.map(toKey)).size < names.length) {
      throw new Error(`Repeated name in the line of name variants: ${line}`)
    }
    for (const name of names) {
      const written = writtenNames.get(toKey(name)) ?? name
      if (written !== name) throw new Error(`Name written in two ways: ${written} and ${name}`)
      writtenNames.set(toKey(name), name)
    }
    const [spellings = [], shortForms = []] = lists
    groups.push({ spellings, shortForms })
  }
  return groups
}

/**
 * Encodes groups of name variants as `createVariantDictionary` of `src/variant-dictionary.ts` reads them.
 *
 * Orders the names and the spellings of each name from the most to the least frequent, and keeps the curated order of short forms.
 * Throws when two names are related in two ways, such as a spelling that is also a short form, because a lookup would return the name twice.
 */
export function encodeVariants(
  groups: readonly VariantGroup[],
  frequencies: ReadonlyMap<string, number>,
  toKey: (name: string) => string,
): string {
  const names = new Map<string, { spellings: Set<string>; shortForms: Set<string> }>()
  for (const { spellings, shortForms } of groups) {
    for (const name of spellings) {
      const entry = names.get(name) ?? { spellings: new Set(), shortForms: new Set() }
      for (const other of spellings) if (other !== name) entry.spellings.add(other)
      for (const shortForm of shortForms) entry.shortForms.add(shortForm)
      names.set(name, entry)
    }
  }
  for (const [name, { spellings, shortForms }] of names) {
    for (const shortForm of shortForms) {
      if (spellings.has(shortForm) || names.get(shortForm)?.shortForms.has(name)) {
        throw new Error(`Names related in two ways: ${name} and ${shortForm}`)
      }
    }
  }
  const getFrequency = (name: string) => frequencies.get(toKey(name)) ?? 0
  const sortByFrequency = (list: Iterable<string>) =>
    [...list].sort((a, b) => getFrequency(b) - getFrequency(a) || a.localeCompare(b))
  return sortByFrequency(names.keys())
    .map(name => {
      const { spellings, shortForms } = names.get(name)!
      const spellingList = spellings.size ? `=${sortByFrequency(spellings).join(",")}` : ""
      const shortFormList = shortForms.size ? `:${[...shortForms].join(",")}` : ""
      return `${name}${spellingList}${shortFormList}`
    })
    .join("|")
}
