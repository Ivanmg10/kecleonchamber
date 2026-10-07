import fs from "fs"
import path from "path"

const DETAILS_PATH = path.join(process.cwd(), "src", "data", "location-details.json")
const NAMES_PATH = path.join(process.cwd(), "src", "data", "location-names.json")

// ── Sources ──

// Gen labels (reused for Serebii gen → game mapping)
const REGION_SEREBII_GAME: Record<string, string> = {
  kanto: "kanto-lgpe",
  johto: "johto-hgss",
  hoenn: "hoenn-oras",
  sinnoh: "sinnoh-bdsp",
  unova: "unova",
  kalos: "kalos",
  alola: "alola",
  galar: "galar",
  paldea: "paldea",
}

async function fetchUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url)
    if (!res.ok) return null
    const buf = await res.arrayBuffer()
    return new TextDecoder("latin1").decode(buf)
  } catch {
    return null
  }
}

// ── Serebii ──

const KNOWN_REGIONS: Record<string, string> = {
  // Kanto
  "pallet-town": "kanto", "viridian-city": "kanto", "pewter-city": "kanto", "cerulean-city": "kanto",
  "vermilion-city": "kanto", "lavender-town": "kanto", "celadon-city": "kanto", "fuchsia-city": "kanto",
  "saffron-city": "kanto", "cinnabar-island": "kanto", "indigo-plateau": "kanto",
  "mt-moon": "kanto", "rock-tunnel": "kanto", "digletts-cave": "kanto", "viridian-forest": "kanto",
  "pokemon-tower": "kanto", "pokemon-mansion": "kanto", "seafoam-islands": "kanto",
  "cerulean-cave": "kanto", "ss-anne": "kanto", "mt-ember": "kanto",
  // Johto
  "new-bark-town": "johto", "cherrygrove-city": "johto", "violet-city": "johto", "azalea-town": "johto",
  "goldenrod-city": "johto", "ecruteak-city": "johto", "olivine-city": "johto", "cianwood-city": "johto",
  "mahogany-town": "johto", "blackthorn-city": "johto", "ruins-of-alph": "johto",
  "sprout-tower": "johto", "union-cave": "johto", "slowpoke-well": "johto", "ilex-forest": "johto",
  "burned-tower": "johto", "national-park": "johto", "lake-of-rage": "johto", "dark-cave": "johto",
  "dragons-den": "johto", "tohjo-falls": "johto", "mt-silver": "johto", "bell-tower": "johto",
  "whirl-islands": "johto", "mt-mortar": "johto",
  // Hoenn
  "littleroot-town": "hoenn", "oldale-town": "hoenn", "petalburg-city": "hoenn", "rustboro-city": "hoenn",
  "dewford-town": "hoenn", "slateport-city": "hoenn", "mauville-city": "hoenn", "verdanturf-town": "hoenn",
  "fallarbor-town": "hoenn", "lavaridge-town": "hoenn", "fortree-city": "hoenn", "lilycove-city": "hoenn",
  "mossdeep-city": "hoenn", "sootopolis-city": "hoenn", "pacifidlog-town": "hoenn", "ever-grande-city": "hoenn",
  "mt-chimney": "hoenn", "meteor-falls": "hoenn", "mt-pyre": "hoenn", "shoal-cave": "hoenn",
  "seafloor-cavern": "hoenn", "cave-of-origin": "hoenn", "sky-pillar": "hoenn",
  "petalburg-woods": "hoenn", "rusturf-tunnel": "hoenn", "granite-cave": "hoenn",
  "safari-zone": "hoenn", "mirage-island": "hoenn", "southern-island": "hoenn", "desert-underpass": "hoenn",
  // Sinnoh
  "twinleaf-town": "sinnoh", "sandgem-town": "sinnoh", "jubilife-city": "sinnoh", "oreburgh-city": "sinnoh",
  "floaroma-town": "sinnoh", "eterna-city": "sinnoh", "hearthome-city": "sinnoh", "solaceon-town": "sinnoh",
  "veilstone-city": "sinnoh", "pastoria-city": "sinnoh", "celestic-town": "sinnoh", "canalave-city": "sinnoh",
  "snowpoint-city": "sinnoh", "sunyshore-city": "sinnoh", "oreburgh-mine": "sinnoh", "oreburgh-gate": "sinnoh",
  "great-marsh": "sinnoh", "eterna-forest": "sinnoh", "valley-windworks": "sinnoh", "fuego-ironworks": "sinnoh",
  "solaceon-ruins": "sinnoh", "trophy-garden": "sinnoh", "old-chateau": "sinnoh",
  "snowpoint-temple": "sinnoh", "resort-area": "sinnoh", "ravaged-path": "sinnoh", "floaroma-meadow": "sinnoh",
  "mt-coronet": "sinnoh", "turnback-cave": "sinnoh", "wayward-cave": "sinnoh",
  "lake-verity": "sinnoh", "lake-valor": "sinnoh", "lake-acuity": "sinnoh",
  "valor-lakefront": "sinnoh", "acuity-lakefront": "sinnoh", "verity-lakefront": "sinnoh",
  "iron-island": "sinnoh", "fullmoon-island": "sinnoh", "newmoon-island": "sinnoh",
  "sendoff-spring": "sinnoh", "spring-path": "sinnoh",
  // Unova
  "nuvema-town": "unova", "accumula-town": "unova", "striaton-city": "unova", "nacrene-city": "unova",
  "castelia-city": "unova", "nimbasa-city": "unova", "driftveil-city": "unova", "mistralton-city": "unova",
  "icirrus-city": "unova", "opelucid-city": "unova", "lacunosa-town": "unova", "undella-town": "unova",
  "anville-town": "unova", "lentimas-town": "unova", "humilau-city": "unova", "aspertia-city": "unova",
  "virbank-city": "unova", "floccesy-town": "unova", "pinwheel-forest": "unova", "desert-resort": "unova",
  "relic-castle": "unova", "lostlorn-forest": "unova", "wellspring-cave": "unova", "twist-mountain": "unova",
  "dragonspiral-tower": "unova", "moor-of-icirrus": "unova", "celestial-tower": "unova",
  "challengers-cave": "unova", "giant-chasm": "unova", "reversal-mountain": "unova",
  "dreamyard": "unova", "black-city": "unova", "white-forest": "unova",
  // Kalos
  "vaniville-town": "kalos", "aquacorde-town": "kalos", "santalune-city": "kalos",
  "camphrier-town": "kalos", "cyllage-city": "kalos", "ambrette-town": "kalos", "geosenge-town": "kalos",
  "shalour-city": "kalos", "coumarine-city": "kalos", "laverre-city": "kalos", "anistar-city": "kalos",
  "couriway-town": "kalos", "snowbelle-city": "kalos", "santalune-forest": "kalos", "azalea-bay": "kalos",
  "pokeball-factory": "kalos", "lost-hotel": "kalos",
  // Alola
  "iki-town": "alola", "hauoli-city": "alola", "he-ahea-city": "alola", "konikoni-city": "alola",
  "malie-city": "alola", "paniola-ranch": "alola",
  "ruins-of-hope": "alola", "ruins-of-conflict": "alola", "ruins-of-life": "alola",
  "ruins-of-abundance": "alola", "brooklet-hill": "alola", "wela-volcano-park": "alola",
  "lush-jungle": "alola", "mount-lanakila": "alola", "altar-of-the-sunne": "alola",
  "altar-of-the-moone": "alola", "ten-carat-hill": "alola", "vast-poni-canyon": "alola",
  // Paldea
  "cabo-poco": "paldea", "mesagoza": "paldea", "cortondo": "paldea", "artazon": "paldea",
  "levincia": "paldea", "cascarrafa": "paldea", "medali": "paldea", "porto-marinada": "paldea",
  "zapapico": "paldea", "montenevera": "paldea", "alfornada": "paldea", "glaseado-mountain": "paldea",
  "great-crater-of-paldea": "paldea", "area-zero": "paldea", "casseroya-lake": "paldea",
}

function slugToSerebii(slug: string): { region: string; name: string } | null {
  let region: string | null = null
  let name = slug

  // Check explicit region prefix
  const prefixMatch = slug.match(/^(kanto|johto|hoenn|sinnoh|unova|kalos|alola|galar|paldea|hisui|kitakami|blueberry)-/)
  if (prefixMatch) {
    region = prefixMatch[1]
    name = slug.slice(region.length + 1)
  } else {
    region = KNOWN_REGIONS[slug] ?? null
    if (!region) return null
  }

  name = name.replace(/-/g, "")
  return { region, name }
}

async function fetchSerebii(slug: string): Promise<{ image: string | null }> {
  const mapped = slugToSerebii(slug)
  if (!mapped) return { image: null }
  const url = `https://www.serebii.net/pokearth/${mapped.region}/${mapped.name}.shtml`
  const html = await fetchUrl(url)
  if (!html) return { image: null }
  const mapMatch = html.match(/\/pokearth\/maps\/[^"]+/)
  if (!mapMatch) return { image: null }
  return { image: `https://www.serebii.net${mapMatch[0]}` }
}

// ── Fandom Spanish ──
const GAME_LABEL_TO_GEN: Record<string, number> = {
  "rojo, azul y amarillo": 1, "rojo y azul": 1, "rojo, verde y azul": 1, "pokémon amarillo": 1,
  "oro, plata y cristal": 2, "oro y plata": 2, "pokémon cristal": 2,
  "rojo fuego y verde hoja": 3, "rubí, zafiro y esmeralda": 3, "rubí y zafiro": 3, "pokémon esmeralda": 3,
  "diamante y perla": 4, "platino": 4, "oro heartgold y plata soulsilver": 4, "heartgold y soulsilver": 4,
  "negro y blanco": 5, "negro 2 y blanco 2": 5,
  "x y y": 6, "rubí omega y zafiro alfa": 6,
  "sol y luna": 7, "ultrasol y ultraluna": 7, "let's go pikachu! y let's go eevee!": 7, "let's go, pikachu! y let's go, eevee!": 7,
  "espada y escudo": 8, "diamante brillante y perla reluciente": 8, "leyendas: arceus": 8, "leyendas pokémon: arceus": 8,
  "escarlata y púrpura": 9,
}

function detectGen(label: string): number | null {
  return GAME_LABEL_TO_GEN[label.trim().toLowerCase()] ?? null
}

function toFullSize(url: string): string {
  return url.replace(/(\.(png|jpg|jpeg|gif))\/.*$/, "$1")
}

async function fetchFandom(pageName: string, wiki: string): Promise<{ image: string | null; images: Record<string, string> }> {
  const base = wiki === "es" ? "pokemon.fandom.com/es" : "pokemon.fandom.com"
  const url = `https://${base}/api.php?action=parse&page=${encodeURIComponent(pageName)}&prop=text&format=json&section=0`
  try {
    const res = await fetch(url)
    if (!res.ok) return { image: null, images: {} }
    const data = await res.json()
    if (data.error) return { image: null, images: {} }
    const html = data.parse.text["*"]

    const result: { image: string | null; images: Record<string, string> } = { image: null, images: {} }

    if (wiki === "es") {
      // Tabbed per-gen images
      const labelRegex = /<span class="wds-tabs__tab-label">\s*([^<]+?)\s*<\/span>/g
      const labels: string[] = []
      let m
      while ((m = labelRegex.exec(html)) !== null) labels.push(m[1].trim())

      const contentSections = html.split(/<div class="wds-tab__content[^>]*>/)
      for (let j = 1; j < contentSections.length; j++) {
        const imgMatch = contentSections[j].match(/<img[^>]*src="(https:\/\/static\.wikia\.nocookie\.net\/espokemon\/images\/[^"]+)"/)
        if (imgMatch) {
          const full = toFullSize(imgMatch[1])
          const gen = labels[j - 1] ? detectGen(labels[j - 1]) : null
          if (gen != null) result.images[String(gen)] = full
          if (!result.image) result.image = full
        }
      }
    }

    // Single infobox image fallback
    if (!result.image) {
      const singleMatch = html.match(/<figure class="pi-item pi-image">[\s\S]*?<img[^>]*src="(https:\/\/static\.wikia\.nocookie\.net\/[^"]+)"/)
      if (singleMatch) result.image = toFullSize(singleMatch[1])
    }

    return result
  } catch {
    return { image: null, images: {} }
  }
}

// ── Main ──

async function main() {
  console.log("Loading data...")
  const names = JSON.parse(fs.readFileSync(NAMES_PATH, "utf-8")) as Record<string, { es: string; en: string }>
  const details = JSON.parse(fs.readFileSync(DETAILS_PATH, "utf-8")) as Record<string, Record<string, unknown>>

  const slugs = Object.keys(names).filter((s) => {
    const low = s.toLowerCase()
    if (low.includes("unknown-all")) return false
    if (low.includes("pokemart")) return false
    if (low.includes("pokecenter")) return false
    if (low.includes("-area")) return false
    if (low.includes("roaming-")) return false
    if (low.includes("underground-path")) return false
    if (low.includes("three-isle-port")) return false
    if (low.includes("-chamber")) return false
    return true
  })

  console.log(`Processing ${slugs.length} locations...`)

  // Stats
  let serebiiCount = 0
  let fandomEsCount = 0
  let fandomEnCount = 0
  const delay = 200

  for (let i = 0; i < slugs.length; i++) {
    const slug = slugs[i]
    const esName = names[slug]?.es
    const enName = names[slug]?.en
    const existing = details[slug] || {}
    const existingImgs = (existing.images || {}) as Record<string, string>
    const hasGoodFandomEs = existing.image && (typeof existing.image === "string") && (existing.image.includes("nocookie.net/espokemon") || existing.image.includes("wikia.nocookie.net")) && Object.keys(existingImgs).length > 1
    let updated = false

    // 1. Try Serebii (add if no image yet or current is Bulbapedia-only)
    const hasImage = !!existing.image
    const isBulbapedia = hasImage && !hasGoodFandomEs && !(existing.image as string).includes("serebii.net")
    if (!hasImage || isBulbapedia) {
      const serebii = await fetchSerebii(slug)
      if (serebii.image) {
        existing.image = serebii.image
        updated = true
        serebiiCount++
      }
    }

    // 2. Try Fandom ES (for per-gen enrichment, or as image source)
    if (esName) {
      const fandomEs = await fetchFandom(esName.replace(/ /g, "_"), "es")
      if (fandomEs.image) {
        if (!updated) existing.image = fandomEs.image
        if (Object.keys(fandomEs.images).length > 0) {
          const merged = { ...existingImgs, ...fandomEs.images }
          existing.images = merged
        }
        updated = true
        fandomEsCount++
      }
    }

    // 3. Try Fandom EN if still no image
    if (!existing.image && enName) {
      const fandomEn = await fetchFandom(enName.replace(/ /g, "_"), "en")
      if (fandomEn.image) {
        existing.image = fandomEn.image
        if (Object.keys(fandomEn.images).length > 0) {
          Object.assign(existingImgs, fandomEn.images)
          existing.images = existingImgs
        }
        updated = true
        fandomEnCount++
      }
    }

    if (updated) {
      details[slug] = existing
    }

    if ((i + 1) % 100 === 0 || i === slugs.length - 1) {
      console.log(`  ${i + 1}/${slugs.length} | serebii: ${serebiiCount} | fandom_es: ${fandomEsCount} | fandom_en: ${fandomEnCount}`)
    }

    // Delay between batches
    if (i % 3 === 2) await new Promise((r) => setTimeout(r, delay))
  }

  fs.writeFileSync(DETAILS_PATH, JSON.stringify(details, null, 2))
  console.log(`\nDone! Serebii: ${serebiiCount}, Fandom ES: ${fandomEsCount}, Fandom EN: ${fandomEnCount}`)
}

main().catch(console.error)
