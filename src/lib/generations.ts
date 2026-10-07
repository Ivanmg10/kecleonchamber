export const VERSION_GROUP_GEN: Record<string, number> = {
  "red-blue": 1, yellow: 1,
  "gold-silver": 2, crystal: 2,
  "ruby-sapphire": 3, emerald: 3, "firered-leafgreen": 3,
  "diamond-pearl": 4, platinum: 4, "heartgold-soulsilver": 4,
  "black-white": 5, "black-2-white-2": 5,
  "x-y": 6, "omega-ruby-alpha-sapphire": 6,
  "sun-moon": 7, "ultra-sun-ultra-moon": 7,
  "lets-go-pikachu-lets-go-eevee": 7,
  "sword-shield": 8, "brilliant-diamond-and-shining-pearl": 8,
  "legends-arceus": 8,
  "scarlet-violet": 9,
}

export const VERSION_GEN: Record<string, number> = {
  red: 1, blue: 1, yellow: 1,
  gold: 2, silver: 2, crystal: 2,
  ruby: 3, sapphire: 3, emerald: 3, firered: 3, leafgreen: 3, colosseum: 3, xd: 3,
  diamond: 4, pearl: 4, platinum: 4, heartgold: 4, soulsilver: 4,
  black: 5, white: 5, "black-2": 5, "white-2": 5,
  x: 6, y: 6, "omega-ruby": 6, "alpha-sapphire": 6,
  sun: 7, moon: 7, "ultra-sun": 7, "ultra-moon": 7,
  "lets-go-pikachu": 7, "lets-go-eevee": 7,
  sword: 8, shield: 8, "brilliant-diamond": 8, "shining-pearl": 8,
  "legends-arceus": 8, "the-isle-of-armor": 8, "the-crown-tundra": 8,
  scarlet: 9, violet: 9, "the-teal-mask": 9, "the-indigo-disk": 9,
}

export const GEN_SPRITE_KEY: Record<number, string> = {
  1: "generation-i",
  2: "generation-ii",
  3: "generation-iii",
  4: "generation-iv",
  5: "generation-v",
  6: "generation-vi",
  7: "generation-vii",
  8: "generation-viii",
  9: "generation-ix",
}

export const GEN_SPRITE_GAME: Record<number, string> = {
  1: "red-blue",
  2: "gold",
  3: "emerald",
  4: "platinum",
  5: "black-white",
  6: "x-y",
  7: "sun-moon",
  8: "sword-shield",
  9: "scarlet-violet",
}

export const GENERATIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const
export type Generation = (typeof GENERATIONS)[number]

// The owner plays up to Gen VI: anything that must pick a generation without
// URL context (root redirects, fallbacks) lands here. When GENERATIONS is
// trimmed, DEFAULT_GEN must stay inside it.
export const DEFAULT_GEN = 6

export const GEN_GRADIENT: Record<number, string> = {
  1: "from-red-500 to-blue-600",
  2: "from-amber-400 to-slate-400",
  3: "from-blue-500 via-red-500 to-emerald-500",
  4: "from-indigo-400 to-pink-500",
  5: "from-slate-800 to-gray-200",
  6: "from-blue-600 to-red-500",
  7: "from-orange-400 to-purple-500",
  8: "from-cyan-500 to-rose-500",
  9: "from-orange-600 to-violet-500",
}

export const GEN_BORDER: Record<number, string> = {
  1: "border-red-600",
  2: "border-amber-500",
  3: "border-blue-600",
  4: "border-indigo-600",
  5: "border-slate-700",
  6: "border-blue-700",
  7: "border-orange-500",
  8: "border-cyan-600",
  9: "border-violet-600",
}

export const GEN_TEXT: Record<number, string> = {
  1: "text-white",
  2: "text-black",
  3: "text-white",
  4: "text-white",
  5: "text-white",
  6: "text-white",
  7: "text-white",
  8: "text-white",
  9: "text-white",
}

export const GEN_LABEL: Record<number, { es: string; en: string }> = {
  1: { es: "Gen I", en: "Gen I" },
  2: { es: "Gen II", en: "Gen II" },
  3: { es: "Gen III", en: "Gen III" },
  4: { es: "Gen IV", en: "Gen IV" },
  5: { es: "Gen V", en: "Gen V" },
  6: { es: "Gen VI", en: "Gen VI" },
  7: { es: "Gen VII", en: "Gen VII" },
  8: { es: "Gen VIII", en: "Gen VIII" },
  9: { es: "Gen IX", en: "Gen IX" },
}

export const VERSION_GRADIENT: Record<string, string> = {
  red: "from-red-500 to-red-600",
  blue: "from-blue-500 to-blue-600",
  yellow: "from-yellow-400 to-yellow-500",
  gold: "from-yellow-500 to-amber-400",
  silver: "from-slate-300 to-slate-400",
  crystal: "from-cyan-300 to-blue-400",
  ruby: "from-red-500 to-red-600",
  sapphire: "from-blue-500 to-blue-600",
  emerald: "from-green-500 to-emerald-400",
  firered: "from-red-600 to-red-700",
  leafgreen: "from-green-500 to-green-600",
  diamond: "from-indigo-400 to-indigo-500",
  pearl: "from-pink-300 to-pink-400",
  platinum: "from-slate-400 to-amber-300",
  heartgold: "from-yellow-500 to-amber-400",
  soulsilver: "from-slate-300 to-slate-400",
  black: "from-zinc-800 to-zinc-700",
  white: "from-zinc-100 to-zinc-200",
  "black-2": "from-blue-600 to-gray-900",
  "white-2": "from-red-500 to-gray-100",
  x: "from-blue-600 to-blue-700",
  y: "from-red-500 to-red-600",
  "omega-ruby": "from-red-500 to-red-600",
  "alpha-sapphire": "from-blue-500 to-blue-600",
  sun: "from-orange-400 to-orange-500",
  moon: "from-purple-500 to-purple-600",
  "ultra-sun": "from-orange-500 to-orange-600",
  "ultra-moon": "from-purple-600 to-purple-700",
  "lets-go-pikachu": "from-yellow-400 to-yellow-500",
  "lets-go-eevee": "from-amber-400 to-amber-500",
  sword: "from-cyan-400 to-cyan-500",
  shield: "from-rose-500 to-rose-600",
  "brilliant-diamond": "from-indigo-400 to-indigo-500",
  "shining-pearl": "from-pink-300 to-pink-400",
  "legends-arceus": "from-teal-500 to-teal-600",
  scarlet: "from-orange-600 to-orange-700",
  violet: "from-violet-500 to-violet-600",
  colosseum: "from-purple-500 to-purple-700",
  xd: "from-slate-600 to-slate-800",
}

export function getGenFromVersionGroup(vg: string): number | null {
  return VERSION_GROUP_GEN[vg] ?? null
}

export function getGenFromVersion(v: string): number | null {
  return VERSION_GEN[v] ?? null
}

export function getPokemonGen(id: number): number {
  if (id <= 151) return 1
  if (id <= 251) return 2
  if (id <= 386) return 3
  if (id <= 493) return 4
  if (id <= 649) return 5
  if (id <= 721) return 6
  if (id <= 809) return 7
  if (id <= 905) return 8
  return 9
}

export const GEN_ALL_GAMES: Record<number, string[]> = {
  1: ["red", "blue", "yellow"],
  2: ["gold", "silver", "crystal"],
  3: ["ruby", "sapphire", "emerald", "firered", "leafgreen", "colosseum", "xd"],
  4: ["diamond", "pearl", "platinum", "heartgold", "soulsilver"],
  5: ["black", "white", "black-2", "white-2"],
  6: ["x", "y", "omega-ruby", "alpha-sapphire"],
  7: ["sun", "moon", "ultra-sun", "ultra-moon", "lets-go-pikachu", "lets-go-eevee"],
  8: ["sword", "shield", "brilliant-diamond", "shining-pearl", "legends-arceus"],
  9: ["scarlet", "violet"],
}

export function getAvailableGens(
  versionGroups: string[]
): Generation[] {
  const gens = new Set<number>()
  for (const vg of versionGroups) {
    const gen = getGenFromVersionGroup(vg)
    if (gen != null) gens.add(gen)
  }
  return [...gens].sort((a, b) => a - b) as Generation[]
}

const SPRITE_BASE = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon"

export function getGenSpriteUrl(id: number, gen: number): string | null {
  if (gen === 1) return `${SPRITE_BASE}/versions/generation-i/red-blue/transparent/${id}.png`
  if (gen === 2) return `${SPRITE_BASE}/versions/generation-ii/gold/transparent/${id}.png`
  if (gen === 3) return `${SPRITE_BASE}/versions/generation-iii/emerald/${id}.png`
  if (gen === 4) return `${SPRITE_BASE}/versions/generation-iv/platinum/${id}.png`
  if (gen === 5) return `${SPRITE_BASE}/versions/generation-v/black-white/${id}.png`
  return null
}

export function getHomeSpriteUrl(id: number): string {
  return `${SPRITE_BASE}/other/home/${id}.png`
}

export const GEN_GAMES: Record<number, { key: string; label: string; hasShiny: boolean; gradient: string }[]> = {
  1: [
    { key: "red-blue", label: "R/A", hasShiny: false, gradient: "from-red-500 to-blue-600" },
    { key: "yellow", label: "A", hasShiny: false, gradient: "from-yellow-400 to-yellow-500" },
  ],
  2: [
    { key: "gold", label: "O", hasShiny: false, gradient: "from-yellow-500 to-amber-400" },
    { key: "silver", label: "P", hasShiny: false, gradient: "from-slate-300 to-slate-400" },
    { key: "crystal", label: "C", hasShiny: false, gradient: "from-cyan-300 to-blue-400" },
  ],
  3: [
    { key: "ruby-sapphire", label: "R/Z", hasShiny: true, gradient: "from-red-500 to-blue-600" },
    { key: "emerald", label: "E", hasShiny: true, gradient: "from-green-500 to-emerald-400" },
    { key: "firered-leafgreen", label: "RF/VH", hasShiny: true, gradient: "from-red-600 to-green-600" },
  ],
  4: [
    { key: "diamond-pearl", label: "D/P", hasShiny: true, gradient: "from-indigo-400 to-pink-400" },
    { key: "platinum", label: "Pt", hasShiny: true, gradient: "from-slate-400 to-amber-300" },
    { key: "heartgold-soulsilver", label: "HG/SS", hasShiny: true, gradient: "from-yellow-500 to-slate-300" },
  ],
  5: [
    { key: "black-white", label: "N/B", hasShiny: true, gradient: "from-gray-800 to-gray-100" },
    { key: "black-2", label: "N2", hasShiny: true, gradient: "from-blue-600 to-gray-900" },
    { key: "white-2", label: "B2", hasShiny: true, gradient: "from-red-500 to-gray-100" },
  ],
}

export function getGenGameSpriteUrl(
  id: number,
  gen: number,
  game: string,
  shiny: boolean,
  female: boolean
): string | null {
  const genKey = GEN_SPRITE_KEY[gen]
  if (!genKey) return null

  // B2/W2 share sprites with B/W
  const gameKey = (game === "black-2" || game === "white-2") ? "black-white" : game

  if (shiny && female) {
    if (gen <= 3) return null
    return `${SPRITE_BASE}/versions/${genKey}/${gameKey}/shiny/female/${id}.png`
  }
  if (shiny) {
    if (gen <= 2) return null
    return `${SPRITE_BASE}/versions/${genKey}/${gameKey}/shiny/${id}.png`
  }
  if (female) {
    if (gen <= 3) return null
    return `${SPRITE_BASE}/versions/${genKey}/${gameKey}/female/${id}.png`
  }
  if (gen <= 2) {
    return `${SPRITE_BASE}/versions/${genKey}/${gameKey}/transparent/${id}.png`
  }
  return `${SPRITE_BASE}/versions/${genKey}/${gameKey}/${id}.png`
}

export function getGenGameBackSpriteUrl(
  id: number,
  gen: number,
  game: string,
  shiny: boolean,
  female: boolean
): string | null {
  const genKey = GEN_SPRITE_KEY[gen]
  if (!genKey) return null

  const gameKey = (game === "black-2" || game === "white-2") ? "black-white" : game

  if (shiny && female) {
    if (gen <= 3) return null
    return `${SPRITE_BASE}/versions/${genKey}/${gameKey}/back/shiny/female/${id}.png`
  }
  if (shiny) {
    if (gen <= 2) return null
    return `${SPRITE_BASE}/versions/${genKey}/${gameKey}/back/shiny/${id}.png`
  }
  if (female) {
    if (gen <= 3) return null
    return `${SPRITE_BASE}/versions/${genKey}/${gameKey}/back/female/${id}.png`
  }
  if (gen <= 1) {
    return `${SPRITE_BASE}/versions/${genKey}/${gameKey}/transparent/back/${id}.png`
  }
  return `${SPRITE_BASE}/versions/${genKey}/${gameKey}/back/${id}.png`
}
