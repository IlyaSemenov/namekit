import { createVariantDictionary } from "../../variant-dictionary"

import { toRussianKey } from "./rules"
import { variants } from "./variants.generated"

/**
 * The variants of the common Russian given names, for `createVariantLookup`: `Саша` for `Александр`, `Александр` for `Саша`, and `Наталия` for `Наталья`.
 *
 * Full names and spellings start with those that the most citizens of Russia with an item in Wikidata have.
 * Short forms start with those that people with the name use most, in the judgment of the namekit authors.
 */
export const ruVariants = /* @__PURE__ */ createVariantDictionary(variants, toRussianKey)
