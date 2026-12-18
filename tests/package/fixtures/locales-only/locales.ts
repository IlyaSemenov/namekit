// A consumer module that imports only the locales entry point, with values whose inferred types come from the locales.

import { en, ru } from "namekit/locales"

export const locales = [en, ru]

export const analyze = (word: string) => ru.analyzeWord(word)

export const getGivenGender = (word: string) => en.analyzeWord(word).given
