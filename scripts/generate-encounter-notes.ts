import fs from "fs"
import path from "path"

const OUTPUT = path.join(__dirname, "..", "src", "data", "encounter-notes.json")

interface SpecialNote {
  [pokemonSlug: string]: {
    [gameId: string]: string
  }
}

const LOCATION_NAMES_ES: Record<string, string> = {
  "pallet-town": "Pueblo Paleta",
  "viridian-city": "Ciudad Verde",
  "pewter-city": "Ciudad Plateada",
  "cerulean-city": "Ciudad Celeste",
  "vermilion-city": "Ciudad Carmín",
  "lavender-town": "Pueblo Lavanda",
  "celadon-city": "Ciudad Azulona",
  "fuchsia-city": "Ciudad Fucsia",
  "saffron-city": "Ciudad Azafrán",
  "cinnabar-island": "Isla Canela",
  "indigo-plateau": "Meseta Añil",
  "new-bark-town": "Pueblo Primavera",
  "cherrygrove-city": "Ciudad Cerezo",
  "violet-city": "Ciudad Malva",
  "azalea-town": "Pueblo Azalea",
  "goldenrod-city": "Ciudad Trigal",
  "ecruteak-city": "Ciudad Iris",
  "olivine-city": "Ciudad Olivo",
  "cianwood-city": "Ciudad Orquídea",
  "mahogany-town": "Pueblo Caoba",
  "blackthorn-city": "Ciudad Endrino",
  "littleroot-town": "Villa Raíz",
  "oldale-town": "Villa Vieja",
  "petalburg-city": "Ciudad Petalia",
  "rustboro-city": "Ciudad Ferrica",
  "dewford-town": "Pueblo Azuliza",
  "slateport-city": "Ciudad Portual",
  "mauville-city": "Ciudad Malvalona",
  "verdanturf-town": "Villa Verde",
  "fallarbor-town": "Pueblo Pardal",
  "lavaridge-town": "Pueblo Lavacalda",
  "fortree-city": "Ciudad Arboleda",
  "lilycove-city": "Ciudad Calagua",
  "mossdeep-city": "Ciudad Algaria",
  "sootopolis-city": "Ciudad Arrecife",
  "ever-grande-city": "Colonia Azalejo",
  "twinleaf-town": "Pueblo Arena",
  "sandgem-town": "Pueblo Arena (laboratorio)",
  "jubilife-city": "Ciudad Jubileo",
  "oreburgh-city": "Ciudad Pirita",
  "floaroma-town": "Pueblo Aromaflor",
  "eterna-city": "Ciudad Vetusta",
  "hearthome-city": "Ciudad Corazón",
  "solaceon-town": "Pueblo Sosiego",
  "veilstone-city": "Ciudad Rocavelo",
  "pastoria-city": "Ciudad Pradera",
  "celestic-town": "Pueblo Caelestis",
  "canalave-city": "Ciudad Canal",
  "snowpoint-city": "Ciudad Puntaneva",
  "sunyshore-city": "Ciudad Marina",
  "nuvema-town": "Pueblo Terracota",
  "accumula-town": "Pueblo Acumulación",
  "striaton-city": "Ciudad Striaton",
  "nacrene-city": "Ciudad Nacrene",
  "castelia-city": "Ciudad Porcelana",
  "nimbasa-city": "Ciudad Fayenza",
  "driftveil-city": "Ciudad Teja",
  "mistralton-city": "Ciudad Niebla",
  "icirrus-city": "Ciudad Gres",
  "opelucid-city": "Ciudad Cannabis",
  "lumiose-city": "Ciudad Luminalia",
  "santalune-city": "Ciudad Novarte",
  "lacunosa-town": "Pueblo Lacunosa",
  "undella-town": "Villa Sotana",
  "humilau-city": "Ciudad Marga",
  "aspertia-city": "Pueblo Asperita",
}

function translateLocation(raw: string): string {
  const key = raw.toLowerCase().replace(/-area$/, "").replace(/ /g, "-")
  if (LOCATION_NAMES_ES[key]) return LOCATION_NAMES_ES[key]

  const name = raw
    .replace(/-area$/, "")
    .replace(/^(kanto|johto|hoenn|sinnoh|unova|kalos|alola|galar|paldea|hisui)-/, "")
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ")

  return name
}

function buildDescription(method: string, location: string, level: number | null): string {
  const loc = translateLocation(location)

  if (method === "gift") {
    if (level != null) return `Recibir como regalo en ${loc} (nivel ${level})`
    return `Recibir como regalo en ${loc}`
  }
  if (method === "only-one") {
    if (level != null) return `Encuentro único en ${loc} (nivel ${level})`
    return `Encuentro único en ${loc}`
  }
  return `${method}: ${loc}`
}

async function main() {
  console.log("Fetching all Pokemon encounters... This will take a while.")

  const existing: SpecialNote = fs.existsSync(OUTPUT)
    ? JSON.parse(fs.readFileSync(OUTPUT, "utf-8"))
    : {}

  const allResults: {
    name: string
    entries: { game: string; method: string; location: string; level: number | null }[]
  }[] = []

  // Fetch up to 1300 Pokemon
  const listRes = await fetch("https://pokeapi.co/api/v2/pokemon?limit=1300")
  const listData = await listRes.json() as { results: { name: string; url: string }[] }

  console.log(`Processing ${listData.results.length} Pokemon...`)

  const BATCH = 15
  let done = 0

  for (let i = 0; i < listData.results.length; i += BATCH) {
    const batch = listData.results.slice(i, i + BATCH)
    const results = await Promise.all(
      batch.map(async (p) => {
        const name = p.name
        try {
          const res = await fetch(p.url)
          const data = await res.json() as {
            location_area_encounters: string
          }
          const encUrl = data.location_area_encounters
          if (!encUrl) return null

          const encRes = await fetch(encUrl)
          if (!encRes.ok) return null

          const encData = await encRes.json() as {
            location_area: { name: string; url: string }
            version_details: {
              version: { name: string }
              max_chance: number
              encounter_details: {
                method: { name: string; url: string }
                min_level: number
                max_level: number
              }[]
            }[]
          }[]

          const entries: { game: string; method: string; location: string; level: number | null }[] = []

          for (const area of encData) {
            for (const vd of area.version_details) {
              for (const enc of vd.encounter_details) {
                const method = enc.method.name
                if (method === "gift" || method === "only-one") {
                  entries.push({
                    game: vd.version.name,
                    method,
                    location: area.location_area.name,
                    level: enc.min_level,
                  })
                }
              }
            }
          }

          if (entries.length > 0) return { name, entries }
          return null
        } catch {
          return null
        }
      })
    )

    for (const r of results) {
      if (r) {
        const notes: Record<string, string> = {}
        for (const e of r.entries) {
          const desc = buildDescription(e.method, e.location, e.level)
          notes[e.game] = desc
        }
        existing[r.name] = { ...(existing[r.name] ?? {}), ...notes }
      }
    }

    done += batch.length
    process.stdout.write(`\r${done}/${listData.results.length}`)
  }

  console.log(`\nSaving ${Object.keys(existing).length} Pokemon with special notes...`)

  const ordered: SpecialNote = {}
  for (const key of Object.keys(existing).sort()) {
    ordered[key] = existing[key]
  }

  fs.writeFileSync(OUTPUT, JSON.stringify(ordered, null, 2))
  console.log("Done!")
}

main().catch(console.error)
