// Uses the modules of the consumer through their emitted declarations; each checked call stays on one line, where every version of TypeScript reports its error.

import { describeName, describeVariants, parser, variantLookup } from "../declarations/names.js"

const givenName: string | null = describeName("Иванова Анна").givenName
void givenName
const gender: "male" | "female" | null = parser.guessGender("John Smith")
void gender
const shortForms: string[] = describeVariants("William").shortForms
void shortForms
const spellings: string[] = variantLookup.getVariants("Stephen").spellings
void spellings

// @ts-expect-error The name is a string.
describeName(1)
