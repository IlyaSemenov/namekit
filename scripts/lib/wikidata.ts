import { readFile } from "node:fs/promises"

// The query service often refuses or drops a query under load, so a failed one gets a few more attempts.
const maxAttempts = 4
const retryDelayMs = 5000

/** Options of `queryWikidata`. */
interface WikidataQueryOptions extends WikidataResultOptions {
  /** The text for each placeholder of the query, such as `NAMES` for `%NAMES%`. */
  values?: Record<string, string>
}

/**
 * Runs the SPARQL query of a file on the Wikidata query service and returns the rows of the result without its header.
 *
 * Repeats a query that fails with a network error, a server error, or a rate limit.
 * Throws when the last response has a non-success HTTP status or its result does not pass the checks of `parseWikidataResult`.
 */
export async function queryWikidata(
  queryFile: string,
  columns: readonly string[],
  { values = {}, ...resultOptions }: WikidataQueryOptions = {},
): Promise<string[][]> {
  let query = await readFile(queryFile, "utf8")
  for (const [name, value] of Object.entries(values)) {
    // A replacement function keeps `$` in the value literal.
    query = query.replaceAll(`%${name}%`, () => value)
  }
  const response = await fetchQuery(query)
  if (!response.ok) {
    throw new Error(`Wikidata query ${queryFile} failed: ${response.status}`)
  }
  try {
    return parseWikidataResult(await response.text(), columns, resultOptions)
  } catch (error) {
    throw new Error(`Wikidata query ${queryFile} failed: ${(error as Error).message}`, {
      cause: error,
    })
  }
}

/** Sends a query to the query service, repeating it as `queryWikidata` describes, and returns the last response. */
async function fetchQuery(query: string): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    let retryAfter = 0
    try {
      const response = await fetch(
        `https://query.wikidata.org/sparql?query=${encodeURIComponent(query)}`,
        {
          headers: {
            Accept: "text/csv",
            "User-Agent": "namekit-scripts (https://github.com/IlyaSemenov/namekit)",
          },
        },
      )
      const canRetry = response.status === 429 || response.status >= 500
      if (!canRetry || attempt === maxAttempts) return response
      retryAfter = Number(response.headers.get("Retry-After")) || 0
    } catch (error) {
      if (attempt === maxAttempts) throw error
    }
    await Bun.sleep(Math.max(retryAfter * 1000, retryDelayMs * attempt))
  }
}

/** Options of `parseWikidataResult`. */
interface WikidataResultOptions {
  /** Accepts a result without rows, for a query that can find nothing. */
  allowEmpty?: boolean
}

/**
 * Returns the rows of a CSV result of the Wikidata query service without its header.
 *
 * Throws when the result does not start with the given columns, has no rows without `allowEmpty`, or has a row of another length.
 */
export function parseWikidataResult(
  text: string,
  columns: readonly string[],
  { allowEmpty = false }: WikidataResultOptions = {},
): string[][] {
  // A query that fails after the response has started returns an error text instead of a failed status, or ends its rows early.
  const [header = [], ...rows] = parseCsv(text)
  if (header.join(",") !== columns.join(",")) {
    throw new Error("its result has no header of the expected columns")
  }
  if (!rows.length && !allowEmpty) {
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
