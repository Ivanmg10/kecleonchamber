import fs from "fs"
import path from "path"

const OUTPUT = path.join(__dirname, "..", "src", "data", "move-learners.json")
const CACHE = path.join(__dirname, ".move-learners-cache.json")

// Wiki scope Gen I-VI: solo estos version groups aportan learnsets (evita que
// especies I-VI arrastren movimientos introducidos en VII+ via juegos modernos).
const GEN16_GROUPS = new Set([
  "red-blue", "yellow", "gold-silver", "crystal", "ruby-sapphire", "emerald",
  "firered-leafgreen", "diamond-pearl", "platinum", "heartgold-soulsilver",
  "black-white", "black-2-white-2", "x-y", "omega-ruby-alpha-sapphire",
])

interface MoveByMethod {
  egg: string[]
  "level-up": string[]
  "level-up-details": { slug: string; minLevel: number }[]
  machine: string[]
  tutor: string[]
}

async function main() {
  console.log("Fetching Pokemon list...")
  // Wiki scope: Gen I-VI (base species live in the first 721 pokemon ids)
  const listRes = await fetch("https://pokeapi.co/api/v2/pokemon?limit=721")
  const listData = await listRes.json() as { results: { name: string; url: string }[] }

  // Clear cache to get fresh data with levels
  const cache: Record<string, Record<string, (string | { slug: string; minLevel: number })[]>> = fs.existsSync(CACHE)
    ? JSON.parse(fs.readFileSync(CACHE, "utf-8"))
    : {}

  const byMove = new Map<string, MoveByMethod & { levelDetails: Map<string, number> }>()

  const BATCH = 8
  let done = 0

  console.log(`Processing ${listData.results.length} Pokemon...`)

  for (let i = 0; i < listData.results.length; i += BATCH) {
    const batch = listData.results.slice(i, i + BATCH)
    const results = await Promise.all(
      batch.map(async (p) => {
        const slug = p.name
        try {
          const res = await fetch(p.url)
          const data: { moves: { move: { name: string }; version_group_details: { move_learn_method: { name: string }; level_learned_at: number; version_group: { name: string } }[] }[] } = await res.json()

          const entry: Record<string, (string | { slug: string; minLevel: number })[]> = {}

          for (const m of data.moves) {
            const seen = new Set<string>()
            const entries: (string | { slug: string; minLevel: number })[] = []
            for (const d of m.version_group_details) {
              if (!GEN16_GROUPS.has(d.version_group.name)) continue
              const method = d.move_learn_method.name
              if (!seen.has(method)) {
                seen.add(method)
                if (method === "level-up") {
                  entries.push({ slug, minLevel: d.level_learned_at })
                } else {
                  entries.push(method)
                }
              }
            }
            entry[m.move.name] = entries
          }
          cache[slug] = entry

          return { slug, moves: data.moves }
        } catch {
          return null
        }
      })
    )

    for (const r of results) {
      if (!r) continue
      for (const m of r.moves) {
        const scoped = m.version_group_details.filter((d) => GEN16_GROUPS.has(d.version_group.name))
        if (scoped.length === 0) continue
        const methods = [...new Set(scoped.map((d) => d.move_learn_method.name))]
        for (const method of methods) {
          if (!byMove.has(m.move.name)) {
            byMove.set(m.move.name, {
              egg: [], "level-up": [], "level-up-details": [],
              machine: [], tutor: [],
              levelDetails: new Map(),
            })
          }
          const entry = byMove.get(m.move.name)!
          if (method === "egg") entry.egg.push(r.slug)
          else if (method === "level-up") {
            entry["level-up"].push(r.slug)
            const minLvl = Math.min(...scoped.filter((d) => d.move_learn_method.name === "level-up").map((d) => d.level_learned_at))
            const existing = entry.levelDetails.get(r.slug)
            if (existing == null || minLvl < existing) {
              entry.levelDetails.set(r.slug, minLvl)
            }
          }
          else if (method === "machine") entry.machine.push(r.slug)
          else if (method === "tutor") entry.tutor.push(r.slug)
        }
      }
    }

    done += batch.length
    process.stdout.write(`\r${done}/${listData.results.length}`)

    if (done % 100 === 0) {
      fs.writeFileSync(CACHE, JSON.stringify(cache, null, 2))
    }
  }

  fs.writeFileSync(CACHE, JSON.stringify(cache, null, 2))

  const output: Record<string, MoveByMethod> = {}
  for (const [move, data] of [...byMove.entries()].sort()) {
    output[move] = {
      egg: [...new Set(data.egg)].sort(),
      "level-up": [...new Set(data["level-up"])].sort(),
      "level-up-details": [...data.levelDetails.entries()].map(([slug, minLevel]) => ({ slug, minLevel })).sort((a, b) => a.slug.localeCompare(b.slug)),
      machine: [...new Set(data.machine)].sort(),
      tutor: [...new Set(data.tutor)].sort(),
    }
  }

  fs.writeFileSync(OUTPUT, JSON.stringify(output))
  console.log(`\nDone! ${Object.keys(output).length} moves indexed`)
}

main().catch(console.error)
