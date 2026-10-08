import fs from "fs"
import path from "path"

const OUTPUT = path.join(__dirname, "..", "src", "data", "species-base-form.json")

async function main() {
  console.log("Fetching species data...")
  // Wiki scope: Gen I-VI (species 1-721)
  const res = await fetch("https://pokeapi.co/api/v2/pokemon-species?limit=721")
  const data = await res.json() as { results: { name: string; url: string }[] }

  const evolvesFrom = new Map<string, string | null>()

  const BATCH = 20
  let done = 0

  for (let i = 0; i < data.results.length; i += BATCH) {
    const batch = data.results.slice(i, i + BATCH)
    const results = await Promise.all(
      batch.map(async (s) => {
        try {
          const r = await fetch(s.url)
          const d = await r.json() as { evolves_from_species: { name: string } | null }
          return { name: s.name, from: d.evolves_from_species?.name ?? null }
        } catch {
          return null
        }
      })
    )
    for (const r of results) {
      if (r) evolvesFrom.set(r.name, r.from)
    }
    done += batch.length
    process.stdout.write(`\r${done}/${data.results.length}`)
  }

  function getBase(slug: string): string {
    const visited = new Set<string>()
    let current = slug
    while (evolvesFrom.has(current)) {
      const prev = evolvesFrom.get(current)
      if (!prev || visited.has(prev) || visited.has(current)) break
      visited.add(current)
      current = prev
    }
    return current
  }

  const output: Record<string, string> = {}
  for (const slug of evolvesFrom.keys()) {
    output[slug] = getBase(slug)
  }

  fs.writeFileSync(OUTPUT, JSON.stringify(output))
  console.log(`\nDone! ${Object.keys(output).length} species mapped`)
}

main().catch(console.error)
