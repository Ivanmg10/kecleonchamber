import Pokedex from "pokedex-promise-v2"
import fs from "fs"
import path from "path"

const P = new Pokedex()

interface SearchEntry {
  id: number
  nameEs: string
  nameEn: string
  nationalNumber: string
  types: string[]
  spriteUrl: string
  slug: string
}

async function fetchPokemonList(): Promise<SearchEntry[]> {
  console.log("Fetching Pokemon species list from PokeAPI...")
  const response = await P.getPokemonsList({ limit: 1302, offset: 0 })

  const entries: SearchEntry[] = []

  const batchSize = 20
  const results = response.results

  for (let i = 0; i < results.length; i += batchSize) {
    const batch = results.slice(i, i + batchSize)
    const promises = batch.map(async (p) => {
      const id = Number(p.url.split("/").filter(Boolean).pop()!)
      const slug = p.name

      try {
        const [pokemon, species] = await Promise.all([
          P.getPokemonByName(slug),
          P.getPokemonSpeciesByName(slug),
        ])

        const nameEs =
          species.names.find((n) => n.language.name === "es")?.name ??
          pokemon.name

        const nameEn =
          species.names.find((n) => n.language.name === "en")?.name ??
          pokemon.name

        const types = pokemon.types.map((t) => t.type.name)
        const spriteUrl =
          pokemon.sprites.other?.home?.front_default ??
          pokemon.sprites.other?.["official-artwork"]?.front_default ??
          pokemon.sprites.front_default ??
          ""

        return {
          id,
          nameEs,
          nameEn,
          nationalNumber: `#${String(id).padStart(3, "0")}`,
          types,
          spriteUrl,
          slug,
        } satisfies SearchEntry
      } catch (err) {
        return null
      }
    })

    const batchResults = await Promise.all(promises)
    const valid = batchResults.filter((e): e is SearchEntry => e !== null)
    entries.push(...valid)

    const processed = Math.min(i + batchSize, results.length)
    console.log(`  Processed ${processed}/${results.length} (${entries.length} valid)`)

    if (i + batchSize < results.length) {
      await new Promise((resolve) => setTimeout(resolve, 200))
    }
  }

  return entries
}

async function main() {
  const outputDir = path.resolve(__dirname, "../src/data")
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true })
  }

  const entries = await fetchPokemonList()
  const outputPath = path.join(outputDir, "pokemon-search.json")

  fs.writeFileSync(outputPath, JSON.stringify(entries, null, 2), "utf-8")
  console.log(`\n~ Written ${entries.length} Pokemon to ${outputPath}`)
}

main().catch(console.error)
