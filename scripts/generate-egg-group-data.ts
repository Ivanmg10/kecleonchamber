import fs from "fs"
import path from "path"

const OUTPUT = path.join(__dirname, "..", "src", "data", "egg-groups.json")
const CACHE = path.join(__dirname, ".egg-group-cache.json")

async function main() {
  console.log("Fetching all Pokemon species...")

  // Wiki scope: Gen I-VI (species 1-721; formes live beyond the 721 first ids)
  const res = await fetch("https://pokeapi.co/api/v2/pokemon-species?limit=721")
  const data = await res.json() as { results: { name: string; url: string }[] }

  console.log(`Processing ${data.results.length} species...`)

  const cache: Record<string, string[]> = fs.existsSync(CACHE)
    ? JSON.parse(fs.readFileSync(CACHE, "utf-8"))
    : {}
  const byGroup = new Map<string, string[]>()

  let done = 0
  const BATCH = 10

  for (let i = 0; i < data.results.length; i += BATCH) {
    const batch = data.results.slice(i, i + BATCH)
    const results = await Promise.all(
      batch.map(async (s) => {
        if (cache[s.name]) return { name: s.name, groups: cache[s.name] }
        try {
          const r = await fetch(s.url)
          const d = await r.json() as { egg_groups: { name: string }[] }
          const groups = d.egg_groups.map((g) => g.name)
          cache[s.name] = groups
          return { name: s.name, groups }
        } catch {
          return null
        }
      })
    )

    for (const r of results) {
      if (r) {
        for (const g of r.groups) {
          if (!byGroup.has(g)) byGroup.set(g, [])
          byGroup.get(g)!.push(r.name)
        }
      }
    }

    done += batch.length
    process.stdout.write(`\r${done}/${data.results.length}`)
  }

  fs.writeFileSync(CACHE, JSON.stringify(cache, null, 2))

  const output: Record<string, string[]> = {}
  for (const [g, slugs] of byGroup) {
    output[g] = slugs.sort()
  }

  fs.writeFileSync(OUTPUT, JSON.stringify(output))
  console.log(`\nDone! ${byGroup.size} egg groups with ${[...byGroup.values()].flat().length} total memberships`)
}

main().catch(console.error)
