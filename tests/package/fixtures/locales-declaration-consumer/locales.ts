// Uses the values of the consumer through their emitted declaration.

import {
  createParser,
  createVariantLookup,
  type Gender,
  type NameVariants,
  type WordEvidence,
} from "namekit"

import {
  analyze,
  findVariants,
  getGivenGender,
  locales,
  variantDictionaries,
} from "../declarations/locales-only/locales.js"

createParser(locales)
const evidence: WordEvidence = analyze("Анна")
void evidence
const gender: Gender | null | undefined = getGivenGender("John")
void gender
createVariantLookup(variantDictionaries)
const variants: NameVariants = findVariants("Bill")
void variants
