import Pokedex from "pokedex-promise-v2"
import fs from "fs"
import path from "path"

const P = new Pokedex()

interface LocationDetails {
  description: string | null
  text: string | null
  image: string | null
  images: Record<string, string>
  connections: { direction: string; name: string; slug: string }[]
  maps: string[]
  hms: string[]
  pageTitle: string | null
}

// Map PokeAPI slug to Bulbapedia page title
function slugToBulbapediaTitle(slug: string): string {
  // Strip region prefix
  const clean = slug
    .replace(/^(kanto|johto|hoenn|sinnoh|unova|kalos|alola|galar|paldea|hisui|kitakami|blueberry)-/, "")
  
  // Special prefixes: if we stripped the region, add it back as a prefix
  const regionMatch = slug.match(/^(kanto|johto|hoenn|sinnoh|unova|kalos|alola|galar|paldea|hisui|kitakami|blueberry)-/)
  const region = regionMatch ? regionMatch[1] : ""
  
  // Title-case and special mappings
  const words = clean.split("-").map((w, i) => {
    if (w === "mt") return "Mt."
    if (w === "ss") return "S.S."
    if (w === "pokemon") return "Pokémon"
    if (w === "hm") return "HM"
    if (w === "tm") return "TM"
    // Don't capitalize articles and prepositions (except first word)
    if (i > 0 && ["of", "the", "and", "in", "on", "at", "to", "for"].includes(w)) {
      return w
    }
    return w.charAt(0).toUpperCase() + w.slice(1)
  })
  
  let title = words.join(" ")
  
  // Add region prefix for disambiguation if it's a common name
  if (region) {
    title = `${region.charAt(0).toUpperCase() + region.slice(1)} ${title}`
  }
  
  return title
}

function extractImages(html: string): { first: string | null; byGen: Record<string, string> } {
  const result: { first: string | null; byGen: Record<string, string> } = { first: null, byGen: {} }

  // Check if an image URL is "junk"
  function isJunkImage(url: string): boolean {
    const low = url.toLowerCase()
    if (low.includes("sticker")) return true
    if (low.includes("spr_")) return true
    if (low.includes("bag_")) return true
    if (low.includes("_vi_")) return true
    if (low.includes("/vs") || low.includes("_vs")) return true // trainer VS portraits
    if (/\/\d{4}[a-z]/i.test(url)) return true
    return false
  }

  function toFullSize(url: string): string {
    const thumbMatch = url.match(/\/thumb\/(.*\/[^\/]+\.(png|jpg|jpeg|gif))\//)
    if (thumbMatch) {
      return `https://archives.bulbagarden.net/media/upload/${thumbMatch[1]}`
    }
    return url
  }

  // Detect generation from filename suffix
  function detectGen(url: string): string | null {
    const filename = url.split("/").pop()?.toLowerCase() ?? ""
    const name = filename.replace(/\.(png|jpg|jpeg|gif)$/, "")
    // Check for known game abbreviation suffixes
    const patterns: [RegExp, string][] = [
      [/_rby$|_rb$|_red_|_blue_|_yellow_/, "1"],
      [/_gsc$|_gold_|_silver_|_crystal_/, "2"],
      [/_rse$|_frlg$|_firered_|_leafgreen_|_ruby_|_sapphire_|_emerald_/, "3"],
      [/_dppt$|_dpp$|_dp$|_pt$|_hgss$|_diamond_|_pearl_|_platinum_|_heartgold_|_soulsilver_|_bdsp_conv/, "4"],
      [/_bw$|_b2w2$|_black_|_white_/, "5"],
      [/_xy$|_oras$|_x_|_y_|_omegaruby_|_alphasapphire_/, "6"],
      [/_sm$|_usum$|_pe$|_sun_|_moon_|_lets.go_/, "7"],
      [/_swsh$|_bdsp$|_sword_|_shield_|_brilliantdiamond_|_shiningpearl_|_legendsarceus/, "8"],
      [/_sv$|_scarlet_|_violet_/, "9"],
    ]
    for (const [regex, gen] of patterns) {
      if (regex.test(name)) return gen
    }
    // Special known prefixes in filename
    if (/_rby\./i.test(url)) return "1"
    if (/_gsc\./i.test(url)) return "2"
    if (/_frlg\./i.test(url) || /_rse\./i.test(url)) return "3"
    if (/_dppt\./i.test(url) || /_hgss\./i.test(url)) return "4"
    if (/_bw\./i.test(url) || /_b2w2\./i.test(url)) return "5"
    if (/_xy\./i.test(url) || /_oras\./i.test(url)) return "6"
    if (/_sm\./i.test(url) || /_usum\./i.test(url) || /_pe\./i.test(url)) return "7"
    if (/_swsh\./i.test(url) || /_bdsp\./i.test(url)) return "8"
    if (/_sv\./i.test(url)) return "9"
    return null
  }

  function isValidImg(img: string, tag: string): boolean {
    if (isJunkImage(img)) return false
    // Skip tiny images
    const wMatch = tag.match(/width="(\d+)"/)
    const hMatch = tag.match(/height="(\d+)"/)
    const w = wMatch ? parseInt(wMatch[1]) : Infinity
    const h = hMatch ? parseInt(hMatch[1]) : Infinity
    if (w <= 60 && h <= 60) return false
    if (h <= 30) return false
    return true
  }

  // Search ALL images on the page that look like location images
  const imgRegex = /<img[^>]*src="([^"]+)"/g
  let match
  while ((match = imgRegex.exec(html)) !== null) {
    const img = match[1]
    if (!isValidImg(img, match[0])) continue
    const fullSize = toFullSize(img)
    const gen = detectGen(fullSize)
    if (gen) {
      result.byGen[gen] = fullSize
    }
    if (!result.first) result.first = fullSize
  }

  return result
}

function extractDescription(html: string): string | null {
  // Look for "Map description" section
  const idx = html.indexOf("Map description")
  if (idx < 0) return null
  
  // Find the first td with text-align:left after the heading
  const afterHeading = html.slice(idx)
  const tdMatch = afterHeading.match(/<td style="text-align:left">([\s\S]*?)<\/td>/)
  if (!tdMatch) return null
  
  // Strip HTML tags and superscript game abbreviations
  let text = tdMatch[1]
    .replace(/<b><sup[^>]*>[\s\S]*?<\/sup><\/b>/g, "") // Remove sup game labels
    .replace(/<br\s*\/?>/g, " ") // Convert <br> to space
    .replace(/<[^>]+>/g, "") // Strip all remaining HTML tags
    .replace(/&nbsp;/g, " ")
    .replace(/&#160;/g, " ")
    .replace(/\s+/g, " ")
    .trim()
  
  if (!text || text.length < 10) return null
  if (text.length > 300) text = text.slice(0, 300) + "..."
  return text
}

function extractText(html: string): string | null {
  // Get first meaningful paragraph
  const pRegex = /<p>([\s\S]*?)<\/p>/g
  let match
  while ((match = pRegex.exec(html)) !== null) {
    const text = match[1].replace(/<[^>]+>/g, "").replace(/&#[0-9]+;/g, "").trim()
    // Skip short or template-generated paragraphs
    if (text.length > 60 && !text.startsWith("{{") && !text.startsWith("|")) {
      return text.slice(0, 400)
    }
  }
  return null
}

function extractConnections(html: string): { direction: string; name: string; slug: string }[] {
  const connections: { direction: string; name: string; slug: string }[] = []
  
  const idx = html.indexOf("Connecting locations")
  if (idx < 0) return connections
  
  const section = html.slice(idx, idx + 5000)
  
  // &#8593; = ↑ (north), &#8595; = ↓ (south)
  // The link follows the arrow, possibly across multiple tags
  // Use [\s\S] instead of . to match across newlines
  
  const northMatch = section.match(/&#8593;[\s\S]*?<a[^>]*title="([^"]+)"[^>]*>[\s\S]*?<\/a>/)
  if (northMatch) {
    // Get the text content from the link
    const linkHtml = northMatch[0].match(/<a[^>]*>([\s\S]*?)<\/a>/)
    const name = linkHtml ? linkHtml[1].replace(/<[^>]+>/g, "").trim() : northMatch[1].replace(/_/g, " ")
    connections.push({ direction: "north", name, slug: northMatch[1].replace(/ /g, "-").toLowerCase() })
  }
  
  const southMatch = section.match(/&#8595;[\s\S]*?<a[^>]*title="([^"]+)"[^>]*>[\s\S]*?<\/a>/)
  if (southMatch) {
    const linkHtml = southMatch[0].match(/<a[^>]*>([\s\S]*?)<\/a>/)
    const name = linkHtml ? linkHtml[1].replace(/<[^>]+>/g, "").trim() : southMatch[1].replace(/_/g, " ")
    connections.push({ direction: "south", name, slug: southMatch[1].replace(/ /g, "-").toLowerCase() })
  }
  
  return connections
}

function extractMaps(html: string): string[] {
  const maps: string[] = []
  // Find map images - look for "Map" in the URL
  const imgRegex = /<img[^>]*src="(https:\/\/archives\.bulbagarden\.net\/media\/upload\/[^"]*Map[^"]*\.png)"/g
  let match
  while ((match = imgRegex.exec(html)) !== null) {
    maps.push(match[1])
  }
  // Also look for locations images
  const locImgRegex = /"Location of[^"]*"[^>]*<img[^>]*src="(https:\/\/archives\.bulbagarden\.net[^"]*\.png)"/g
  while ((match = locImgRegex.exec(html)) !== null) {
    if (!maps.includes(match[1])) maps.push(match[1])
  }
  return maps.slice(0, 5) // Max 5 maps
}

function extractHMs(html: string): string[] {
  const hms: string[] = []
  // Find HM requirements in the "Required for navigation" section
  const hmRegex = /Required for navigation[\s\S]*?<table[^>]*>([\s\S]*?)<\/table>/
  const match = html.match(hmRegex)
  if (!match) return hms
  
  // Find linked move/item names
  const linkRegex = /<a[^>]*title="([^"]+)"[^>]*>([^<]+)<\/a>/g
  let linkMatch
  const hmNames = new Set<string>()
  while ((linkMatch = linkRegex.exec(match[1])) !== null) {
    const name = linkMatch[2].trim()
    if (name && name !== "None") hmNames.add(name)
  }
  
  return Array.from(hmNames)
}

async function fetchBulbapediaData(slug: string): Promise<LocationDetails | null> {
  const title = slugToBulbapediaTitle(slug)
  
  try {
    const url = `https://bulbapedia.bulbagarden.net/w/api.php?action=parse&page=${encodeURIComponent(title)}&prop=text&format=json&section=0`
    const res = await fetch(url)
    if (!res.ok) return null
    const data = await res.json()
    
    if (data.error) {
      // No fallback, just skip
      return null
    }
    
    const html = data.parse.text["*"]
    const imgs = extractImages(html)
    return {
      description: extractDescription(html),
      text: extractText(html),
      image: imgs.first,
      images: imgs.byGen,
      connections: extractConnections(html),
      maps: extractMaps(html),
      hms: extractHMs(html),
      pageTitle: data.parse.title,
    }
  } catch {
    return null
  }
}

async function main() {
  console.log("Fetching all locations from PokeAPI...")
  const response = await P.getLocationsList({ limit: 2000, offset: 0 })
  const slugs = response.results.map((r) => r.name)
  
  console.log(`Found ${slugs.length} locations. Fetching Bulbapedia data...`)
  
  // Only process locations that are likely to have Bulbapedia pages
  // Skip very obscure ones
  const targetSlugs = slugs.filter((s) => {
    const low = s.toLowerCase()
    if (low.includes("unknown-all")) return false
    if (low.includes("pokemart")) return false
    if (low.includes("pokecenter")) return false
    if (low.includes("-area")) return false
    if (low.includes("roaming-")) return false
    if (low.includes("underground-path")) return false
    if (low.includes("pokemon-center")) return false
    if (low.includes("three-isle-port")) return false
    if (low.includes("monean-chamber")) return false
    if (low.includes("liptoo-chamber")) return false
    if (low.includes("weepth-chamber")) return false
    if (low.includes("dilford-chamber")) return false
    if (low.includes("scufib-chamber")) return false
    if (low.includes("rixy-chamber")) return false
    if (low.includes("viapos-chamber")) return false
    if (low.includes("kanto-altering-cave")) return false
    // Skip duplicate-looking names
    if (/^[a-z]+-route-\d+--/.test(low)) return false
    return true
  })
  
  console.log(`Processing ${targetSlugs.length} locations (filtered from ${slugs.length})...`)
  
  const details: Record<string, LocationDetails> = {}
  let success = 0
  let failed = 0
  const delay = 300 // ms between requests to be respectful
  
  for (let i = 0; i < targetSlugs.length; i++) {
    const slug = targetSlugs[i]
    
    const result = await fetchBulbapediaData(slug)
    if (result && (result.description || result.text || result.maps.length > 0 || result.connections.length > 0)) {
      details[slug] = result
      success++
    } else {
      failed++
    }
    
    if ((i + 1) % 50 === 0 || i === targetSlugs.length - 1) {
      console.log(`  ${i + 1}/${targetSlugs.length} | success: ${success}, failed: ${failed}`)
    }
    
    // Rate limit
    await new Promise((r) => setTimeout(r, delay))
  }
  
  const outPath = path.join(process.cwd(), "src", "data", "location-details.json")
  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, JSON.stringify(details, null, 2))
  
  console.log(`\nDone! ${success} locations with data, ${failed} without.`)
  console.log(`Written to ${outPath}`)
}

main().catch(console.error)
