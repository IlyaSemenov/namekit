import { existsSync } from "node:fs"
import { mkdir, mkdtemp, readdir, readFile, rename, rm } from "node:fs/promises"
import { join } from "node:path"

import { toEnglishKey } from "../../../src/locales/en/rules"
import type { DictionarySource, GenderCode } from "../../lib/dictionary"

// US Social Security Administration, national data on given names of US births, a public-domain work of the US government.
// The SSA site refuses scripted downloads, so the build fetches a Wayback Machine copy and checks its hash.
const ssaUrl =
  "https://web.archive.org/web/20261127055533id_/https://www.ssa.gov/oact/babynames/names.zip"
const ssaSha256 = "cd78e975ed7bb358e018dd62fbe14ced89295e9581c49172ca4eedcb011b3724"
// Birth years of people who use the names today.
const ssaFirstYear = 1940
// The number of the most frequent names that the dictionary keeps.
const ssaNameCount = 4000
// The share of births of one sex at which a name is gendered rather than unisex.
const ssaGenderShare = 0.95
// Placeholders that the SSA data records for children registered without a name; they are not given names.
const ssaPlaceholders = new Set(
  [
    "Baby",
    "Babyboy",
    "Babygirl",
    "Boy",
    "Child",
    "Female",
    "Girl",
    "Infant",
    "Male",
    "Na",
    "Noname",
    "Notnamed",
    "Unk",
    "Unknown",
    "Unnamed",
  ].map(toEnglishKey),
)

const cacheDir = join(import.meta.dir, "../../../.cache")

/** The most frequent given names of US births, gendered by the share of births of each sex. */
export const dictionary: DictionarySource = {
  description:
    "US Social Security Administration data on given names of births since 1940 (public domain)",
  toKey: toEnglishKey,
  async loadNames() {
    const births = await loadBirths()
    const names = new Map<string, GenderCode>()
    const ranked = [...births].sort(
      ([keyA, a], [keyB, b]) => b.m + b.f - (a.m + a.f) || keyA.localeCompare(keyB),
    )
    for (const [key, { m, f }] of ranked.slice(0, ssaNameCount)) {
      const maleShare = m / (m + f)
      names.set(
        key,
        maleShare >= ssaGenderShare ? "m" : maleShare <= 1 - ssaGenderShare ? "f" : "u",
      )
    }
    return names
  },
  async loadFrequencies() {
    return new Map([...(await loadBirths())].map(([key, { m, f }]) => [key, m + f]))
  },
}

/** Returns the births of each sex since `ssaFirstYear` by name key, without the placeholders. */
async function loadBirths(): Promise<Map<string, { m: number; f: number }>> {
  const dir = await downloadSsa()
  const births = new Map<string, { m: number; f: number }>()
  for (const file of await readdir(dir)) {
    const year = /^yob(\d{4})\.txt$/u.exec(file)?.[1]
    if (!year || Number(year) < ssaFirstYear) continue
    const text = await readFile(join(dir, file), "utf8")
    for (const line of text.trim().split(/\r?\n/u)) {
      const [name, sex, count] = line.split(",")
      const key = toEnglishKey(name!)
      if (ssaPlaceholders.has(key)) continue
      const entry = births.get(key) ?? { m: 0, f: 0 }
      entry[sex === "M" ? "m" : "f"] += Number(count)
      births.set(key, entry)
    }
  }
  return births
}

/** Downloads and unpacks the pinned SSA archive into the cache, once, and returns its directory. */
async function downloadSsa(): Promise<string> {
  const dir = join(cacheDir, `ssa-${ssaSha256.slice(0, 12)}`)
  // The directory appears only after the archive is checked and unpacked completely, so an interrupted or failed run starts over.
  if (existsSync(dir)) return dir
  const response = await fetch(ssaUrl)
  if (!response.ok) throw new Error(`SSA download failed: ${response.status}`)
  const archive = await response.bytes()
  const hash = new Bun.CryptoHasher("sha256").update(archive).digest("hex")
  if (hash !== ssaSha256) {
    throw new Error(`SSA archive has sha256 ${hash}, expected ${ssaSha256}`)
  }
  await mkdir(cacheDir, { recursive: true })
  const tempDir = await mkdtemp(join(cacheDir, "ssa-download-"))
  try {
    const archiveFile = join(tempDir, "names.zip")
    await Bun.write(archiveFile, archive)
    const unzip = Bun.spawnSync(["unzip", "-q", archiveFile, "-d", join(tempDir, "names")])
    if (unzip.exitCode !== 0) throw new Error(`unzip failed: ${unzip.stderr}`)
    await rename(join(tempDir, "names"), dir)
  } finally {
    await rm(tempDir, { recursive: true, force: true })
  }
  return dir
}
