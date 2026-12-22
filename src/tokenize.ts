/** A word or an initial of a name as written in the input. */
export interface Token {
  text: string
  /** The token is a single letter, with or without a period, such as `J.`. */
  initial: boolean
}

/** The tokens of a name, the position of its comma, and its generational suffix. */
export interface TokenizedName {
  tokens: Token[]
  /** The number of tokens before the comma, or `null` without a comma; a comma that only sets off the suffix does not count. */
  comma: number | null
  /** The generational suffix as written, such as `Jr.`, which is not among the tokens; `null` when absent. */
  suffix: string | null
}

// Each part of a word starts with a letter, which combining marks may follow.
const word = /^\p{L}[\p{L}\p{M}]*(?:['’\u2010\u2011-]\p{L}[\p{L}\p{M}]*)*$/u
const initial = /^\p{L}\.?$/u

/** Returns whether the text is a single word that can be a part of a name. */
export function isWord(text: string): boolean {
  return word.test(text)
}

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
 * Splits a name into words and initials, and takes off its generational suffix.
 *
 * Normalizes the input to NFC and collapses whitespace, and splits glued initials, such as `И.И.Иванов`, into separate tokens.
 * A suffix is a chunk of text between whitespace and commas that `isSuffix` accepts, after at least one other word, at the end of the name or before a comma: `John Smith Jr.`, `Smith, John, Jr.`, or `Smith Jr., John`.
 * Returns `null` when the input is empty, has more than one suffix or more than one comma besides those that set off the suffix, or contains a token that cannot be part of a name, such as a digit, an email address, or an abbreviation like `Dr.`: such input is not a plain personal name, and guessing at its parts would be unreliable.
 */
export function tokenizeName(
  input: string,
  isSuffix: (chunk: string) => boolean,
): TokenizedName | null {
  const tokens: Token[] = []
  let comma: number | null = null
  let suffix: string | null = null
  for (const [index, part] of input.normalize("NFC").split(",").entries()) {
    const chunks = part.split(/\s+/u).filter(chunk => chunk)
    // The first word of the input is a part of the name even when it looks like a suffix.
    if (chunks.length > (index === 0 ? 1 : 0) && isSuffix(chunks.at(-1)!)) {
      if (suffix !== null) return null
      suffix = chunks.pop()!
      // The commas around a suffix alone, as in `John Smith, Jr.`, do not separate parts of the name.
      if (!chunks.length) continue
      // A second suffix, as in `John Smith Jr III`, would be read as a family name.
      if (isSuffix(chunks.at(-1)!)) return null
    }
    if (index > 0) {
      if (comma !== null) return null
      comma = tokens.length
    }
    for (const chunk of chunks) {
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
  return tokens.length ? { tokens, comma, suffix } : null
}
