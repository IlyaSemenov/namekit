export { en } from "./en/locale"
export { enVariants } from "./en/variants"
export { ru } from "./ru/locale"
export { ruVariants } from "./ru/variants"
// The types of the locales, their evidence, and the name variants, so that a consumer that imports only this entry point can name them in its declarations.
export type { Gender, Locale, WordEvidence } from "../locale"
export type { NameVariants, VariantDictionary } from "../variants"
