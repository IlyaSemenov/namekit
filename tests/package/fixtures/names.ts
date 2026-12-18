// A consumer module of the package: its values have inferred types that come from the package, so that their declarations must name its types.

import { createParser } from "namekit"
import { en, ru } from "namekit/locales"

export const parser = createParser([ru, en])

export function describeName(input: string) {
  return parser.parseName(input)
}
