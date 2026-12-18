/** Returns the dictionary key of an English word: lowercase, without diacritics, apostrophes, and hyphens, as the source data spells names. */
export function toEnglishKey(word: string): string {
  return word
    .normalize("NFD")
    .replaceAll(/[\p{M}'’-]/gu, "")
    .toLowerCase()
}
