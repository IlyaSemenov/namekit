import { createVariantDictionary } from "../../variant-dictionary"

import { toEnglishKey } from "./rules"
import { variants } from "./variants.generated"

/**
 * The variants of the common given names of the US, for `createVariantLookup`: `Bill` for `William`, `William` for `Bill`, and `Steven` for `Stephen`.
 *
 * Full names and spellings start with the names given most often at birth in the US.
 * Short forms start with those that people with the name use most, in the judgment of the namekit authors.
 */
export const enVariants = /* @__PURE__ */ createVariantDictionary(variants, toEnglishKey)
