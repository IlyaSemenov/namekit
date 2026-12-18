/** A word or an initial of a name as written in the input. */
export interface Token {
  text: string
  /** The token is a single letter, with or without a period, such as `J.`. */
  initial: boolean
}

/** The tokens of a name and the position of its comma. */
export interface TokenizedName {
  tokens: Token[]
  /** The number of tokens before the comma, or `null` without a comma. */
  comma: number | null
}

// Each part of a word starts with a letter, which combining marks may follow.
const word = /^\p{L}[\p{L}\p{M}]*(?:['’\u2010\u2011-]\p{L}[\p{L}\p{M}]*)*$/u
const initial = /^\p{L}\.?$/u

const unicodeHyphen = /[\u2010\u2011]/u
const unicodeHyphens = /[\u2010\u2011]/gu

/**
 * Returns a word with each hyphen written as `-`.
 *
 * Besides `-`, a word may contain the hyphen U+2010 and the non-breaking hyphen U+2011, which word processors insert.
 */
export function normalizeHyphens(word: string): string {
  // Most words have no such hyphen, and a test is cheaper than a replacement that finds nothing.
  return unicodeHyphen.test(word) ? word.replaceAll(unicodeHyphens, "-") : word
}

/**
 * Splits a name into words and initials.
 *
 * Normalizes the input to NFC and collapses whitespace, and splits glued initials, such as `И.И.Иванов`, into separate tokens.
 * Returns `null` when the input is empty, has more than one comma, or contains a token that cannot be part of a name, such as a digit, an email address, or an abbreviation like `Jr.`: such input is not a plain personal name, and guessing at its parts would be unreliable.
 */
export function tokenizeName(input: string): TokenizedName | null {
  const parts = input.normalize("NFC").split(",")
  if (parts.length > 2) return null
  const tokens: Token[] = []
  let comma: number | null = null
  for (const [index, part] of parts.entries()) {
    if (index === 1) {
      comma = tokens.length
    }
    for (const chunk of part.split(/\s+/u)) {
      if (!chunk) continue
      // A period ends an initial, so `И.И.Иванов` holds three tokens.
      for (const piece of chunk.match(/[^.]+\.?|\./gu) ?? []) {
        if (initial.test(piece)) {
          tokens.push({ text: piece, initial: true })
        } else if (word.test(piece)) {
          tokens.push({ text: piece, initial: false })
        } else {
          return null
        }
      }
    }
  }
  // A comma must separate two non-empty parts.
  if (comma === 0 || comma === tokens.length) return null
  return tokens.length ? { tokens, comma } : null
}
