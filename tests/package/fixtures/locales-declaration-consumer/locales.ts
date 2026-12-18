// Uses the values of the consumer through their emitted declaration.

import { createParser, type Gender, type WordEvidence } from "namekit"

import { analyze, getGivenGender, locales } from "../declarations-locales/locales.js"

createParser(locales)
const evidence: WordEvidence = analyze("Анна")
void evidence
const gender: Gender | null | undefined = getGivenGender("John")
void gender
