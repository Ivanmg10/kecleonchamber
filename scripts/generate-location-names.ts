import Pokedex from "pokedex-promise-v2"
import fs from "fs"
import path from "path"

const P = new Pokedex()

// Manual Spanish names for well-known locations (official game translations)
const MANUAL_ES: Record<string, string> = {
  // === KANTO ===
  "pallet-town": "Pueblo Paleta",
  "viridian-city": "Ciudad Verde",
  "viridian-forest": "Bosque Verde",
  "pewter-city": "Ciudad Plateada",
  "cerulean-city": "Ciudad Celeste",
  "cerulean-cave": "Cueva Celeste",
  "vermilion-city": "Ciudad Carmín",
  "lavender-town": "Pueblo Lavanda",
  "celadon-city": "Ciudad Azulona",
  "fuchsia-city": "Ciudad Fucsia",
  "saffron-city": "Ciudad Azafrán",
  "cinnabar-island": "Isla Canela",
  "indigo-plateau": "Meseta Añil",
  "mt-moon": "Mt. Moon",
  "rock-tunnel": "Túnel Roca",
  "digletts-cave": "Cueva Diglett",
  "pokemon-tower": "Torre Pokémon",
  "pokemon-mansion": "Mansión Pokémon",
  "seafoam-islands": "Islas Espuma",
  "kanto-power-plant": "Central Energía",
  "kanto-safari-zone": "Zona Safari",
  "kanto-victory-road-1": "Calle Victoria 1",
  "kanto-victory-road-2": "Calle Victoria 2",
  "ss-anne": "S.S. Anne",
  "mt-ember": "Monte Ascuas",
  "berry-forest": "Bosque Baya",
  "icefall-cave": "Cueva Glaciar",
  "pattern-bush": "Arbusto Patrón",
  "lost-cave": "Cueva Perdida",
  "kindle-road": "Camino Candente",
  "treasure-beach": "Playa Tesoro",
  "cape-brink": "Cabo Extremo",
  "bond-bridge": "Puente Unión",
  "three-isle-port": "Puerto Tercera Isla",
  "resort-gorgeous": "Complejo Magnífico",
  "water-labyrinth": "Laberinto Acuático",
  "five-isle-meadow": "Pradera Quinta Isla",
  "memorial-pillar": "Pilar Conmemorativo",
  "outcast-island": "Isla Intemperie",
  "green-path": "Vía Verde",
  "water-path": "Vía Acuática",
  "ruin-valley": "Valle Ruinas",
  "trainer-tower": "Torre Entrenador",
  "canyon-entrance": "Entrada Cañón",
  "sevault-canyon": "Cañón Sevault",
  "tanoby-ruins": "Ruinas Tanoby",
  "one-island": "Primera Isla",
  "two-island": "Segunda Isla",
  "three-island": "Tercera Isla",
  "four-island": "Cuarta Isla",
  "five-island": "Quinta Isla",
  "six-island": "Sexta Isla",
  "seven-island": "Séptima Isla",
  "birth-island": "Isla Origen",
  "navel-rock": "Roca Ombligo",
  "three-isle-path": "Sendero Tercera Isla",

  // === JOHTO ===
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
  "ruins-of-alph": "Ruinas Alfa",
  "sprout-tower": "Torre Bellsprout",
  "union-cave": "Cueva Unión",
  "slowpoke-well": "Pozo Slowpoke",
  "ilex-forest": "Bosque Ilex",
  "burned-tower": "Torre Quemada",
  "national-park": "Parque Nacional",
  "lake-of-rage": "Lago de la Furia",
  "dark-cave": "Cueva Oscura",
  "dragons-den": "Guarida Dragón",
  "tohjo-falls": "Cataratas Tohjo",
  "mt-silver": "Monte Plateado",
  "bell-tower": "Torre Campana",
  "whirl-islands": "Islas Remolino",
  "johto-safari-zone": "Zona Safari Johto",
  "mt-mortar": "Monte Mortero",

  // === HOENN ===
  "littleroot-town": "Pueblo Raíz",
  "oldale-town": "Pueblo Escaso",
  "petalburg-city": "Ciudad Petalia",
  "rustboro-city": "Ciudad Ferrica",
  "dewford-town": "Pueblo Azurita",
  "slateport-city": "Ciudad Portual",
  "mauville-city": "Ciudad Malvalona",
  "verdanturf-town": "Pueblo Verdegal",
  "fallarbor-town": "Pueblo Oromar",
  "lavaridge-town": "Pueblo Lavacalda",
  "fortree-city": "Ciudad Arborada",
  "lilycove-city": "Ciudad Calagua",
  "mossdeep-city": "Ciudad Algaria",
  "sootopolis-city": "Ciudad Arrecípolis",
  "pacifidlog-town": "Pueblo Oromar Flotante",
  "ever-grande-city": "Ciudad Colosalia",
  "mt-chimney": "Monte Cenizo",
  "meteor-falls": "Cascadas Meteoro",
  "mt-pyre": "Monte Pírico",
  "shoal-cave": "Cueva Cardumen",
  "seafloor-cavern": "Caverna Abisal",
  "cave-of-origin": "Cueva Origen",
  "sky-pillar": "Pilar Celeste",
  "petalburg-woods": "Bosque Petalia",
  "rusturf-tunnel": "Túnel Vertuf",
  "granite-cave": "Cueva Granito",
  "mt-coronet": "Monte Corona",
  "safari-zone": "Zona Safari",
  "hoenn-safari-zone": "Zona Safari Hoenn",
  "hoenn-victory-road": "Calle Victoria Hoenn",
  "mirage-island": "Isla Espejismo",
  "southern-island": "Isla del Sur",
  "desert-underpass": "Pasadizo Desértico",

  // === SINNOH ===
  "twinleaf-town": "Pueblo Hojaverde",
  "sandgem-town": "Pueblo Arena",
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
  "oreburgh-mine": "Mina Pirita",
  "oreburgh-gate": "Puerta Pirita",
  "great-marsh": "Gran Pantano",
  "eterna-forest": "Bosque Vetusta",
  "valley-windworks": "Valle Eólico",
  "fuego-ironworks": "Forja Fuego",
  "solaceon-ruins": "Ruinas Sosiego",
  "trophy-garden": "Jardín Trofeo",
  "old-chateau": "Vieja Mansión",
  "snowpoint-temple": "Templo Puntaneva",
  "resort-area": "Zona de Descanso",
  "sinnoh-victory-road": "Calle Victoria Sinnoh",
  "ravaged-path": "Sendero Escarpado",
  "floaroma-meadow": "Pradera Aromaflor",

  // === UNOVA ===
  "nuvema-town": "Pueblo Teracrúa",
  "accumula-town": "Pueblo Acumulativa",
  "striaton-city": "Ciudad Gres",
  "nacrene-city": "Ciudad Esmalte",
  "castelia-city": "Ciudad Porcelana",
  "nimbasa-city": "Ciudad Mayólica",
  "driftveil-city": "Ciudad Fayenza",
  "mistralton-city": "Ciudad Teja",
  "icirrus-city": "Ciudad Caolín",
  "opelucid-city": "Ciudad Marga",
  "lacunosa-town": "Pueblo Laguna",
  "undella-town": "Pueblo Arenisca",
  "anville-town": "Pueblo Reposia",
  "lentimas-town": "Pueblo Ladrillo",
  "humilau-city": "Ciudad Marga",
  "aspertia-city": "Ciudad Engobe",
  "virbank-city": "Ciudad Hormigón",
  "floccesy-town": "Pueblo Terracota",
  "pinwheel-forest": "Bosque Azulejo",
  "desert-resort": "Resort Desierto",
  "relic-castle": "Castillo Ancestral",
  "lostlorn-forest": "Bosque Perdido",
  "wellspring-cave": "Cueva Manantial",
  "twist-mountain": "Monte Tuerca",
  "dragonspiral-tower": "Torre Duodraco",
  "moor-of-icirrus": "Pantano de Caolín",
  "celestial-tower": "Torre Caelestis",
  "challengers-cave": "Cueva Aspirante",
  "unova-victory-road": "Calle Victoria Unova",
  "giant-chasm": "Grieta Gigante",
  "relic-passage": "Pasadizo Ruinas",
  "reversal-mountain": "Monte Reversible",
  "clay-tunnel": "Túnel Arcilla",

  // === KALOS ===
  "vaniville-town": "Pueblo Boceto",
  "aquacorde-town": "Pueblo Acuarela",
  "santalune-city": "Ciudad Novarte",
  "lumiose-city": "Ciudad Luminalia",
  "camphrier-town": "Pueblo Trecendris",
  "cyllage-city": "Ciudad Relieve",
  "ambrette-town": "Pueblo Petroglifo",
  "geosenge-town": "Pueblo Crómlech",
  "shalour-city": "Ciudad Yantra",
  "coumarine-city": "Ciudad Témpera",
  "laverre-city": "Ciudad Mosaico",
  "anistar-city": "Ciudad Fluxus",
  "couriway-town": "Pueblo Desenlace",
  "snowbelle-city": "Ciudad Fractal",
  "santalune-forest": "Bosque de Novarte",
  "kalos-victory-road": "Calle Victoria Kalos",
  "azalea-bay": "Bahía Azalea",
  "pokeball-factory": "Fábrica Poké Ball",
  "lost-hotel": "Hotel Perdido",

  // === ALOLA ===
  "iki-town": "Pueblo Iki",
  "hauoli-city": "Ciudad Hauoli",
  "he-ahea-city": "Ciudad Heahea",
  "royal-avenue": "Bulevar Real",
  "konikoni-city": "Ciudad Konikoni",
  "malie-city": "Ciudad Malíe",
  "paniola-ranch": "Rancho Paniola",
  "ruins-of-hope": "Ruinas de la Esperanza",
  "ruins-of-conflict": "Ruinas del Conflicto",
  "ruins-of-life": "Ruinas de la Vida",
  "ruins-of-abundance": "Ruinas de la Abundancia",
  "brooklet-hill": "Colina Saltagua",
  "wela-volcano-park": "Parque Volcán Wela",
  "lush-jungle": "Jungla Umbría",
  "mount-lanakila": "Monte Lanakila",
  "altar-of-the-sunne": "Altar del Sol",
  "altar-of-the-moone": "Altar de la Luna",
  "ten-carat-hill": "Colina Diez Quilates",
  "vaster-pokemon-center": "PokéCenter Vaster",
  "vast-poni-canyon": "Cañón de Poni",
  
  // === GALAR ===
  "postwick": "Pueblo Yarda",
  "wedgehurst": "Pueblo Ladera",
  "motostoke": "Ciudad Pistón",
  "turffield": "Pueblo Hoyuelo",
  "hulbury": "Pueblo Amura",
  "hammerlocke": "Ciudad Artejo",
  "stow-on-side": "Pueblo Ladrillo",
  "ballonlea": "Pueblo Plié",
  "circhester": "Ciudad Auriga",
  "spikemuth": "Pueblo Crampón",
  "wyndon": "Ciudad Puntera",
  "galar-mine": "Mina de Galar",
  "slumbering-weald": "Bosque Oniria",
  "galar-mine-no-2": "Mina de Galar n.º 2",
  "glimwood-tangle": "Bosque Lumirinto",
  "route-9-tunnel": "Túnel Ruta 9",
  "crown-tundra": "Nieves de la Corona",

  // === PALDEA ===
  "cabo-poco": "Cabo Poco",
  "mesagoza": "Meseta de Ciudad Meseta",
  "cortondo": "Pueblo Altamía",
  "artazon": "Pueblo Artazon",
  "levincia": "Ciudad Leudalfa",
  "cascarrafa": "Pueblo Cábala",
  "medali": "Pueblo Medali",
  "porto-marinada": "Puerto Marinada",
  "zapapico": "Pueblo Zapapico",
  "montenevera": "Pueblo Hozkailu",
  "alfornada": "Pueblo Alforno",
  "glaseado-mountain": "Montaña de Glaseado",
  "great-crater-of-paldea": "Gran Cráter de Paldea",
  "area-zero": "Área Cero",
  "casseroya-lake": "Lago Casseroya",
  "south-province-area-one": "Área 1 (Sur)",
  "south-province-area-two": "Área 2 (Sur)",
  "south-province-area-three": "Área 3 (Sur)",
  "south-province-area-four": "Área 4 (Sur)",
  "south-province-area-five": "Área 5 (Sur)",
  "south-province-area-six": "Área 6 (Sur)",
  "east-province-area-one": "Área 1 (Este)",
  "east-province-area-two": "Área 2 (Este)",
  "east-province-area-three": "Área 3 (Este)",
  "west-province-area-one": "Área 1 (Oeste)",
  "west-province-area-two": "Área 2 (Oeste)",
  "west-province-area-three": "Área 3 (Oeste)",
  "north-province-area-one": "Área 1 (Norte)",
  "north-province-area-two": "Área 2 (Norte)",
  "north-province-area-three": "Área 3 (Norte)",
  "tagtree-thicket": "Bosque Tagtree",
  "socarrat-trail": "Sendero Socarrat",
}

// Location type prefixes for auto-generation
const AUTO_PREFIXES: Record<string, string> = {
  city: "Ciudad",
  town: "Pueblo",
  route: "Ruta",
  cave: "Cueva",
  forest: "Bosque",
  tower: "Torre",
  island: "Isla",
  isle: "Isla",
  mountain: "Monte",
  sea: "Mar",
  water: "Agua",
  lake: "Lago",
  ocean: "Océano",
  river: "Río",
  desert: "Desierto",
  safari: "Safari",
  path: "Sendero",
  chamber: "Cámara",
  "power-plant": "Central Energía",
  "victory-road": "Calle Victoria",
  gate: "Puerta",
  tunnel: "Túnel",
  meadow: "Pradera",
  marsh: "Pantano",
  ruins: "Ruinas",
  temple: "Templo",
  garden: "Jardín",
  mansion: "Mansión",
  factory: "Fábrica",
  ranch: "Rancho",
  volcano: "Volcán",
  jungle: "Jungla",
  altar: "Altar",
  canyon: "Cañón",
  spring: "Manantial",
  falls: "Cataratas",
}

// Known region prefixes in PokeAPI names
const REGION_PREFIXES = [
  "kanto", "johto", "hoenn", "sinnoh", "unova", "kalos", "alola", "galar", "paldea",
  "hisui", "kitakami", "blueberry",
]

function stripRegionPrefix(name: string): string {
  const lower = name.toLowerCase()
  for (const prefix of REGION_PREFIXES) {
    if (lower.startsWith(prefix + "-")) {
      return name.slice(prefix.length + 1)
    }
  }
  return name
}

function beautifyName(name: string): string {
  return name
    .split("-")
    .map((w) => {
      if (w === "mt") return "Mt."
      if (w === "ss") return "S.S."
      if (w === "hm") return "HM"
      if (w === "tm") return "TM"
      return w.charAt(0).toUpperCase() + w.slice(1)
    })
    .join(" ")
}

function detectLocationType(slug: string): string | null {
  const lower = slug.toLowerCase()
  if (lower.includes("city")) return "city"
  if (lower.includes("town")) return "town"
  if (lower.includes("route")) return "route"
  if (lower.includes("cave")) return "cave"
  if (lower.includes("forest")) return "forest"
  if (lower.includes("tower")) return "tower"
  if (lower.includes("island") || lower.includes("isle")) return "island"
  if (lower.includes("mountain") || lower.includes("mt-")) return "mountain"
  if (lower.includes("sea") || lower.includes("water") || lower.includes("lake") || lower.includes("ocean")) return "water"
  if (lower.includes("river")) return "river"
  if (lower.includes("desert")) return "desert"
  if (lower.includes("safari")) return "safari"
  if (lower.includes("path")) return "path"
  if (lower.includes("chamber")) return "chamber"
  if (lower.includes("power-plant")) return "power-plant"
  if (lower.includes("victory-road")) return "victory-road"
  if (lower.includes("gate")) return "gate"
  if (lower.includes("tunnel")) return "tunnel"
  if (lower.includes("meadow")) return "meadow"
  if (lower.includes("marsh")) return "marsh"
  if (lower.includes("ruins")) return "ruins"
  if (lower.includes("temple")) return "temple"
  if (lower.includes("garden")) return "garden"
  if (lower.includes("mansion")) return "mansion"
  if (lower.includes("factory")) return "factory"
  if (lower.includes("ranch")) return "ranch"
  if (lower.includes("volcano")) return "volcano"
  if (lower.includes("jungle")) return "jungle"
  if (lower.includes("altar")) return "altar"
  if (lower.includes("canyon")) return "canyon"
  if (lower.includes("spring")) return "spring"
  if (lower.includes("falls")) return "falls"
  if (lower.includes("pokemon-league") || lower.includes("elite")) return "league"
  return null
}

function autoGenerateSpanishName(slug: string): string {
  const cleanName = stripRegionPrefix(slug)
  const type = detectLocationType(slug)
  
  if (type && AUTO_PREFIXES[type]) {
    const prefix = AUTO_PREFIXES[type]
    // For routes, extract the number
    if (type === "route") {
      const match = cleanName.match(/route[-\s]*(\d+)/i)
      if (match) return `Ruta ${match[1]}`
      return `Ruta ${cleanName.replace(/route[-\s]*/i, "")}`
    }
    // For cities/towns, the prefix IS the type, name follows
    if (type === "city" || type === "town") {
      // Extract the city name part
      const namePart = cleanName.replace(/city|town/gi, "").replace(/-/g, " ").trim()
      if (namePart) return `${prefix} ${beautifyName(namePart)}`
    }
    // For other types, prefix the name
    const stripped = cleanName.replace(new RegExp(type, "gi"), "").replace(/-/g, " ").trim()
    if (stripped) return `${prefix} ${beautifyName(stripped)}`
    return `${prefix} ${beautifyName(cleanName)}`
  }
  
  return beautifyName(cleanName)
}

interface LocationNameEntry {
  es: string
  en: string
  region: string | null
}

async function main() {
  console.log("Fetching all locations from PokeAPI...")
  const response = await P.getLocationsList({ limit: 2000, offset: 0 })
  
  const names: Record<string, LocationNameEntry> = {}
  let manualCount = 0
  let autoCount = 0

  // First pass: collect all slugs
  const slugs = response.results.map((r) => r.name)
  
  // Batch fetch location details in groups of 20
  const batchSize = 20
  for (let i = 0; i < slugs.length; i += batchSize) {
    const batch = slugs.slice(i, i + batchSize)
    const details = await Promise.all(
      batch.map((slug) =>
        P.getLocationByName(slug).catch(() => null)
      )
    )
    
    for (let j = 0; j < batch.length; j++) {
      const slug = batch[j]
      const detail = details[j]
      const cleanSlug = stripRegionPrefix(slug)
      
      // Get English name from API or auto-generate
      let enName: string
      let regionName: string | null = null
      if (detail) {
        const enEntry = detail.names.find((n) => n.language.name === "en")
        enName = enEntry?.name ?? beautifyName(cleanSlug)
        regionName = detail.region?.name ?? null
      } else {
        enName = beautifyName(cleanSlug)
      }

      // Check manual Spanish translation
      if (MANUAL_ES[slug]) {
        names[slug] = { es: MANUAL_ES[slug], en: enName, region: regionName }
        manualCount++
      } else if (MANUAL_ES[cleanSlug]) {
        names[slug] = { es: MANUAL_ES[cleanSlug], en: enName, region: regionName }
        manualCount++
      } else {
        names[slug] = { es: autoGenerateSpanishName(slug), en: enName, region: regionName }
        autoCount++
      }
    }
    
    if ((i + batchSize) % 100 === 0 || i + batchSize >= slugs.length) {
      console.log(`  Processed ${Math.min(i + batchSize, slugs.length)}/${slugs.length} locations...`)
    }
  }

  const outPath = path.join(process.cwd(), "src", "data", "location-names.json")
  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, JSON.stringify(names, null, 2))
  
  console.log(`Done! ${manualCount} manual, ${autoCount} auto-generated, ${Object.keys(names).length} total`)
  console.log(`Written to ${outPath}`)
}

main().catch(console.error)
