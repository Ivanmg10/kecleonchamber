export const GAME_POKEDEX: Record<string, { name: string; pokedexNames: string[] }> = {
  "red-blue": { name: "Kanto", pokedexNames: ["kanto"] },
  "yellow": { name: "Kanto", pokedexNames: ["kanto"] },
  "gold": { name: "Johto", pokedexNames: ["original-johto"] },
  "silver": { name: "Johto", pokedexNames: ["original-johto"] },
  "crystal": { name: "Johto", pokedexNames: ["original-johto"] },
  "ruby-sapphire": { name: "Hoenn", pokedexNames: ["hoenn"] },
  "emerald": { name: "Hoenn", pokedexNames: ["hoenn"] },
  "firered-leafgreen": { name: "Kanto", pokedexNames: ["kanto"] },
  "diamond-pearl": { name: "Sinnoh", pokedexNames: ["original-sinnoh"] },
  "platinum": { name: "Sinnoh", pokedexNames: ["extended-sinnoh"] },
  "heartgold-soulsilver": { name: "Johto", pokedexNames: ["updated-johto"] },
  "black-white": { name: "Unova", pokedexNames: ["original-unova"] },
  "black-2": { name: "Unova", pokedexNames: ["updated-unova"] },
  "white-2": { name: "Unova", pokedexNames: ["updated-unova"] },
  "x-y": { name: "Kalos", pokedexNames: ["kalos-central", "kalos-coastal", "kalos-mountain"] },
  "omega-ruby-alpha-sapphire": { name: "Hoenn", pokedexNames: ["updated-hoenn"] },
}

export const REGIONAL_DEX_NAMES: Record<number, { es: string; en: string }> = {
  1: { es: "Kanto", en: "Kanto" },
  2: { es: "Johto", en: "Johto" },
  3: { es: "Hoenn", en: "Hoenn" },
  4: { es: "Sinnoh", en: "Sinnoh" },
  5: { es: "Unova", en: "Unova" },
  6: { es: "Kalos", en: "Kalos" },
}

export const NATIONAL_MAX: Record<number, number> = {
  1: 151,
  2: 251,
  3: 386,
  4: 493,
  5: 649,
  6: 721,
}

export type DexType = "regional" | "national" | "obtainable"
