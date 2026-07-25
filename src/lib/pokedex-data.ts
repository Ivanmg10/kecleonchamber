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
  "sun-moon": { name: "Alola", pokedexNames: ["original-alola"] },
  "ultra-sun-ultra-moon": { name: "Alola", pokedexNames: ["extended-alola"] },
  "lets-go-pikachu-lets-go-eevee": { name: "Kanto", pokedexNames: ["updated-kanto"] },
  "sword-shield": { name: "Galar", pokedexNames: ["galar"] },
  "brilliant-diamond-and-shining-pearl": { name: "Sinnoh", pokedexNames: ["original-sinnoh"] },
  "legends-arceus": { name: "Hisui", pokedexNames: ["hisui"] },
  "scarlet-violet": { name: "Paldea", pokedexNames: ["paldea"] },
}

export const REGIONAL_DEX_NAMES: Record<number, { es: string; en: string }> = {
  1: { es: "Kanto", en: "Kanto" },
  2: { es: "Johto", en: "Johto" },
  3: { es: "Hoenn", en: "Hoenn" },
  4: { es: "Sinnoh", en: "Sinnoh" },
  5: { es: "Unova", en: "Unova" },
  6: { es: "Kalos", en: "Kalos" },
  7: { es: "Alola", en: "Alola" },
  8: { es: "Galar", en: "Galar" },
  9: { es: "Paldea", en: "Paldea" },
}

export const NATIONAL_MAX: Record<number, number> = {
  1: 151,
  2: 251,
  3: 386,
  4: 493,
  5: 649,
  6: 721,
  7: 809,
  8: 905,
  9: 1025,
}

export type DexType = "regional" | "national" | "obtainable"
