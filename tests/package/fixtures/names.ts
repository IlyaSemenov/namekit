// A consumer module of the package: its values have inferred types that come from the package, so that their declarations must name its types.

import { createParser, createVariantLookup } from "namekit"
import { en, enVariants, ru } from "namekit/locales"

export const parser = createParser([ru, en])

export const variantLookup = createVariantLookup([enVariants])

export function describeName(input: string) {
  return parser.parseName(input)
}

export function describeVariants(givenName: string) {
  return variantLookup.getVariants(givenName)
}
