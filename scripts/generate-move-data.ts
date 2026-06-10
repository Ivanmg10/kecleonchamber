import fs from "fs"
import path from "path"

const MOVES_URL = "https://pokeapi.co/api/v2/move?limit=1000"
const CACHE_FILE = path.join(__dirname, ".move-cache.json")
const OUTPUT_FILE = path.join(__dirname, "..", "src", "data", "move-data.json")

interface MoveData {
  type: string
  category: string
  power: number | null
  accuracy: number | null
  pp: number | null
}

interface MoveCache {
  [name: string]: MoveData
}

function loadCache(): MoveCache {
  try {
    if (fs.existsSync(CACHE_FILE)) {
      return JSON.parse(fs.readFileSync(CACHE_FILE, "utf-8"))
    }
  } catch {}
  return {}
}

function saveCache(cache: MoveCache) {
  fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2))
}

async function fetchMoveData(name: string): Promise<MoveData | null> {
  try {
    const res = await fetch(`https://pokeapi.co/api/v2/move/${name}`)
    if (!res.ok) return null
    const data = await res.json() as {
      type: { name: string }
      damage_class: { name: string } | null
      power: number | null
      accuracy: number | null
      pp: number | null
    }
    return {
      type: data.type.name,
      category: data.damage_class?.name ?? "status",
      power: data.power,
      accuracy: data.accuracy,
      pp: data.pp,
    }
  } catch {
    return null
  }
}

async function main() {
  console.log("Fetching move list...")
  const listRes = await fetch(MOVES_URL)
  const listData = await listRes.json() as {
    results: { name: string }[]
  }
  const allMoves = listData.results.map((m) => m.name)
  console.log(`Found ${allMoves.length} moves`)

  const cache = loadCache()
  let cached = 0
  let fetched = 0
  const batchSize = 8

  for (let i = 0; i < allMoves.length; i += batchSize) {
    const batch = allMoves.slice(i, i + batchSize)
    const promises = batch.map(async (name) => {
      if (cache[name]) {
        cached++
        return
      }
      const data = await fetchMoveData(name)
      if (data) {
        cache[name] = data
        fetched++
        process.stdout.write(".")
      }
    })
    await Promise.all(promises)
    saveCache(cache)
  }

  const ordered: MoveCache = {}
  for (const name of Object.keys(cache).sort()) {
    ordered[name] = cache[name]
  }

  const dir = path.dirname(OUTPUT_FILE)
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(ordered))

  console.log(`\nDone! Cached: ${cached}, Fetched: ${fetched}, Total: ${Object.keys(cache).length}`)
}

main().catch(console.error)
