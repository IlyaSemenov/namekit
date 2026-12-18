import { readFile } from "node:fs/promises"

/**
 * Runs the SPARQL query of a file on the Wikidata query service and returns the rows of the result without its header.
 *
 * Throws when the response has a non-success HTTP status or its result does not pass the checks of `parseWikidataResult`.
 */
export async function queryWikidata(
  queryFile: string,
  columns: readonly string[],
): Promise<string[][]> {
  const query = await readFile(queryFile, "utf8")
  const response = await fetch(
    `https://query.wikidata.org/sparql?query=${encodeURIComponent(query)}`,
    {
      headers: {
        Accept: "text/csv",
        "User-Agent": "namekit-scripts (https://github.com/IlyaSemenov/namekit)",
      },
    },
  )
  if (!response.ok) {
    throw new Error(`Wikidata query ${queryFile} failed: ${response.status}`)
  }
  try {
    return parseWikidataResult(await response.text(), columns)
  } catch (error) {
    throw new Error(`Wikidata query ${queryFile} failed: ${(error as Error).message}`, {
      cause: error,
    })
  }
}

/**
 * Returns the rows of a CSV result of the Wikidata query service without its header.
 *
 * Throws when the result does not start with the given columns, has no rows, or has a row of another length.
 */
export function parseWikidataResult(text: string, columns: readonly string[]): string[][] {
  // A query that fails after the response has started returns an error text instead of a failed status, or ends its rows early.
  const [header = [], ...rows] = parseCsv(text)
  if (header.join(",") !== columns.join(",")) {
    throw new Error("its result has no header of the expected columns")
  }
  if (!rows.length) {
    throw new Error("its result has no rows")
  }
  if (rows.some(row => row.length !== columns.length)) {
    throw new Error("its result has malformed rows; the query may have timed out")
  }
  return rows
}

/** Returns the ID of a Wikidata entity from its URI, such as `Q5` from `http://www.wikidata.org/entity/Q5`. */
export function toEntityId(uri: string): string {
  return uri.split("/").at(-1)!
}

/** Parses CSV with quoted fields, as the Wikidata query service writes it. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  for (const line of text.trim().split(/\r?\n/u)) {
    const fields: string[] = []
    for (const match of line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/gu)) {
      fields.push(match[1]?.replaceAll('""', '"') ?? match[2] ?? "")
    }
    rows.push(fields)
  }
  return rows
}
