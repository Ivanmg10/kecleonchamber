// Shared labels for items/moves sections (ES/EN), kept out of React components
// so server pages and client components use one source.

export const ITEM_CATEGORY_LABELS: Record<string, { es: string; en: string }> = {
  "stat-boosts": { es: "Subida de stats", en: "Stat boosts" },
  medicines: { es: "Medicinas", en: "Medicines" },
  "pokeball": { es: "Poké Balls", en: "Poké Balls" },
  gems: { es: "Gemas", en: "Gems" },
  mail: { es: "Correo", en: "Mail" },
  "vital-items": { es: "Objetos clave", en: "Key items" },
  "milestone-progress-items": { es: "Progreso", en: "Progress" },
  "type-enhancement": { es: "Mejora de tipo", en: "Type enhancement" },
  "effort-drop": { es: "Reducir esfuerzo", en: "Effort drop" },
  "training": { es: "Entrenamiento", en: "Training" },
  "evolution": { es: "Piedras de evolución", en: "Evolution stones" },
  "battle-items": { es: "Objetos de batalla", en: "Battle items" },
  "bearer": { es: "Objeto especial", en: "Bearer" },
  "choice": { es: "Elegidos", en: "Choice items" },
  "held-items": { es: "Equipables", en: "Held items" },
  "grass-seeds": { es: "Semillas", en: "Seeds" },
  "incrense": { es: "Incienso", en: "Incense" },
  "lavender-seeds": { es: "Semillas", en: "Seeds" },
  "luck": { es: "Suerte", en: "Luck" },
  "lucky-eggs": { es: "Huevo Suerte", en: "Luck" },
  machines: { es: "MT / MO", en: "TM / HM" },
  "other": { es: "Otros", en: "Other" },
  "mints": { es: "Mindulas", en: "Mints" },
  "pages": { es: "Páginas", en: "Pages" },
  "poke-blocks": { es: "Bloques", en: "Poké Blocks" },
  "powder": { es: "Polvos", en: "Powder" },
  "awakening": { es: "Despertar", en: "Awakening" },
  "repels": { es: "Repelentes", en: "Repels" },
  "plates": { es: "Placas", en: "Plates" },
  "special": { es: "Especiales", en: "Special" },
  "ultra-ball": { es: "Ultra Ball", en: "Ultra Ball" },
  "dowsing": { es: "Detector", en: "Dowsing" },
  "rotom-bike": { es: "Rotom", en: "Rotom" },
  "rotom-cat": { es: "Rotom", en: "Rotom" },
  "armor": { es: "Armaduras", en: "Armor" },
  "calm": { es: "Calmantes", en: "Calm" },
  "flutes": { es: "Flautas", en: "Flutes" },
  "fresh": { es: "Ingredientes", en: "Fresh ingredients" },
  "drinks": { es: "Bebidas", en: "Drinks" },
  "sweets": { es: "Dulces", en: "Sweets" },
}

export const MACHINE_CATEGORY = "machines"

export const VERSION_GROUP_LABEL: Record<string, { es: string; en: string }> = {
  "red-blue": { es: "Rojo/Azul", en: "Red/Blue" },
  "yellow": { es: "Amarillo", en: "Yellow" },
  "gold-silver": { es: "Oro/Plata", en: "Gold/Silver" },
  "crystal": { es: "Cristal", en: "Crystal" },
  "ruby-sapphire": { es: "Rubí/Zafiro", en: "Ruby/Sapphire" },
  "emerald": { es: "Esmeralda", en: "Emerald" },
  "firered-leafgreen": { es: "F. Rojo/V. Hoja", en: "FireRed/LeafGreen" },
  "diamond-pearl": { es: "Diamante/Perla", en: "Diamond/Pearl" },
  "platinum": { es: "Platino", en: "Platinum" },
  "heartgold-soulsilver": { es: "HeartGold/SoulSilver", en: "HeartGold/SoulSilver" },
  "black-white": { es: "Negro/Blanco", en: "Black/White" },
  "black-2-white-2": { es: "Negro 2/Blanco 2", en: "Black 2/White 2" },
  "x-y": { es: "X/Y", en: "X/Y" },
  "omega-ruby-alpha-sapphire": { es: "Rubí Omega/Zafiro Alpha", en: "Omega Ruby/Alpha Sapphire" },
}

export const MOVE_CATEGORY_LABEL: Record<string, { es: string; en: string }> = {
  physical: { es: "Físico", en: "Physical" },
  special: { es: "Especial", en: "Special" },
  status: { es: "Estado", en: "Status" },
}

export const VERSION_GAME_LABEL: Record<string, { es: string; en: string }> = {
  red: { es: "Rojo", en: "Red" }, blue: { es: "Azul", en: "Blue" }, yellow: { es: "Amarillo", en: "Yellow" },
  gold: { es: "Oro", en: "Gold" }, silver: { es: "Plata", en: "Silver" }, crystal: { es: "Cristal", en: "Crystal" },
  ruby: { es: "Rubí", en: "Ruby" }, sapphire: { es: "Zafiro", en: "Sapphire" }, emerald: { es: "Esmeralda", en: "Emerald" },
  firered: { es: "Fuego Rojo", en: "FireRed" }, leafgreen: { es: "Hoja Verde", en: "LeafGreen" },
  diamond: { es: "Diamante", en: "Diamond" }, pearl: { es: "Perla", en: "Pearl" }, platinum: { es: "Platino", en: "Platinum" },
  heartgold: { es: "Oro HeartGold", en: "HeartGold" }, soulsilver: { es: "Plata SoulSilver", en: "SoulSilver" },
  black: { es: "Negro", en: "Black" }, white: { es: "Blanco", en: "White" },
  "black-2": { es: "Negro 2", en: "Black 2" }, "white-2": { es: "Blanco 2", en: "White 2" },
  x: { es: "X", en: "X" }, y: { es: "Y", en: "Y" },
  "omega-ruby": { es: "Rubí Omega", en: "Omega Ruby" }, "alpha-sapphire": { es: "Zafiro Alpha", en: "Alpha Sapphire" },
}

export const GAMES_BY_GEN: Record<number, string[]> = {
  1: ["red", "blue", "yellow"],
  2: ["gold", "silver", "crystal"],
  3: ["ruby", "sapphire", "emerald", "firered", "leafgreen"],
  4: ["diamond", "pearl", "platinum", "heartgold", "soulsilver"],
  5: ["black", "white", "black-2", "white-2"],
  6: ["x", "y", "omega-ruby", "alpha-sapphire"],
}

export function categoryLabel(cat: string, locale: string): string {
  return ITEM_CATEGORY_LABELS[cat]?.[locale as "es" | "en"] ?? cat
}

export function gameLabel(version: string, locale: string): string {
  return VERSION_GAME_LABEL[version]?.[locale as "es" | "en"] ?? version
}
