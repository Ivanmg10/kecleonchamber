import fs from "fs"
import path from "path"

interface FandomImages {
  image: string | null
  images: Record<string, string>
}

// Map Spanish game names from tab labels to generation numbers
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

function normalizeLabel(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ").replace(/["""]/g, "\"")
}

function detectGenFromLabel(label: string): number | null {
  return GAME_LABEL_TO_GEN[normalizeLabel(label)] ?? null
}

function toFullSize(url: string): string {
  return url.replace(/(\.(png|jpg|jpeg|gif))\/.*$/, "$1")
}

function extractFromFandom(html: string): FandomImages {
  const result: FandomImages = { image: null, images: {} }

  // Find tab labels
  const labels: string[] = []
  const labelRegex = /<span class="wds-tabs__tab-label">\s*([^<]+?)\s*<\/span>/g
  let m
  while ((m = labelRegex.exec(html)) !== null) {
    labels.push(m[1].trim())
  }

  // Find all images in tab content divs
  const allImgs: { url: string; gen: number | null }[] = []
  const contentSections = html.split(/<div class="wds-tab__content[^>]*>/)
  
  for (let j = 1; j < contentSections.length; j++) {
    const imgMatch = contentSections[j].match(/<img[^>]*src="(https:\/\/static\.wikia\.nocookie\.net\/espokemon\/images\/[^"]+)"/)
    if (imgMatch) {
      const full = toFullSize(imgMatch[1])
      const gen = labels[j - 1] ? detectGenFromLabel(labels[j - 1]) : null
      allImgs.push({ url: full, gen })
    }
  }

  // Build result
  for (const { url, gen } of allImgs) {
    if (gen != null) result.images[String(gen)] = url
    if (!result.image) result.image = url
  }

  // Fallback: single image
  if (!result.image) {
    const singleMatch = html.match(/<figure class="pi-item pi-image">[\s\S]*?<img[^>]*src="(https:\/\/static\.wikia\.nocookie\.net\/espokemon\/images\/[^"]+)"/)
    if (singleMatch) result.image = toFullSize(singleMatch[1])
  }

  return result
}

async function fetchPage(pageName: string): Promise<FandomImages | null> {
  try {
    const url = `https://pokemon.fandom.com/es/api.php?action=parse&page=${encodeURIComponent(pageName)}&prop=text&format=json&section=0`
    const res = await fetch(url)
    if (!res.ok) return null
    const data = await res.json()
    if (data.error) return null
    return extractFromFandom(data.parse.text["*"])
  } catch {
    return null
  }
}

async function main() {
  const namesPath = path.join(process.cwd(), "src", "data", "location-names.json")
  const names = JSON.parse(fs.readFileSync(namesPath, "utf-8")) as Record<string, { es: string; en: string }>

  const detailsPath = path.join(process.cwd(), "src", "data", "location-details.json")
  let details: Record<string, Record<string, unknown>>
  try {
    details = JSON.parse(fs.readFileSync(detailsPath, "utf-8"))
  } catch {
    details = {}
  }

  const slugs = Object.keys(names).filter((s) => {
    const low = s.toLowerCase()
    if (low.includes("unknown-all")) return false
    if (low.includes("pokemart")) return false
    if (low.includes("pokecenter")) return false
    if (low.includes("-area")) return false
    if (low.includes("roaming-")) return false
    if (low.includes("underground-path")) return false
    // Only fetch meaningful locations (not obscure duplicate names)
    if (low.includes("three-isle-port")) return false
    if (low.includes("-chamber")) return false
    return true
  })

  console.log(`Processing ${slugs.length} locations...`)
  let updated = 0
  let hasGenImgs = 0

  // Process in larger batches since API is fast
  const batchSize = 10
  for (let i = 0; i < slugs.length; i += batchSize) {
    const batch = slugs.slice(i, i + batchSize)
    const results = await Promise.all(
      batch.map(async (slug) => {
        const esName = names[slug]?.es
        if (!esName) return null
        const pageName = esName.replace(/ /g, "_")
        const result = await fetchPage(pageName)
        return result ? { slug, result } : null
      })
    )

    for (const r of results) {
      if (!r) continue
      const { slug, result } = r
      const existing = details[slug] || {}
      const existingImgs = (existing.images || {}) as Record<string, string>
      const merged = { ...existingImgs, ...result.images }

      details[slug] = { ...existing, image: result.image || existing.image, images: merged }
      updated++
      if (Object.keys(result.images).length > 0) hasGenImgs++
    }

    if ((i + batchSize) % 100 === 0 || i + batchSize >= slugs.length) {
      console.log(`  ${Math.min(i + batchSize, slugs.length)}/${slugs.length} | updated: ${updated} | gen imgs: ${hasGenImgs}`)
    }

    // Small delay to be respectful
    await new Promise((r) => setTimeout(r, 100))
  }

  fs.writeFileSync(detailsPath, JSON.stringify(details, null, 2))
  console.log(`\nDone! ${updated} updated with Fandom images, ${hasGenImgs} with per-gen images.`)
}

main().catch(console.error)
