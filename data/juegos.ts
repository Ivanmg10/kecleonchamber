export type ClaveJuego =
  | "rojo" | "azul" | "amarillo" | "oro" | "plata" | "cristal"
  | "rubi" | "zafiro" | "esmeralda" | "rojofuego" | "verdehoja"
  | "diamante" | "perla" | "platino" | "heartgold" | "soulsilver"
  | "negro" | "blanco" | "negro2" | "blanco2"
  | "colosseum" | "xd" | "battle-revolution"

export interface Juego {
  clave: ClaveJuego
  nombre: string
  gen: 1 | 2 | 3 | 4 | 5
  region: string | null
  spinoff: boolean
  claveLocalizacion: string | null // nombre del campo en {{Localización}} de WikiDex
}

export const JUEGOS: readonly Juego[] = [
  { clave: "rojo", nombre: "Rojo", gen: 1, region: "Kanto", spinoff: false, claveLocalizacion: "rojo" },
  { clave: "azul", nombre: "Azul", gen: 1, region: "Kanto", spinoff: false, claveLocalizacion: "azul" },
  { clave: "amarillo", nombre: "Amarillo", gen: 1, region: "Kanto", spinoff: false, claveLocalizacion: "amarillo" },
  { clave: "oro", nombre: "Oro", gen: 2, region: "Johto", spinoff: false, claveLocalizacion: "oro" },
  { clave: "plata", nombre: "Plata", gen: 2, region: "Johto", spinoff: false, claveLocalizacion: "plata" },
  { clave: "cristal", nombre: "Cristal", gen: 2, region: "Johto", spinoff: false, claveLocalizacion: "cristal" },
  { clave: "rubi", nombre: "Rubí", gen: 3, region: "Hoenn", spinoff: false, claveLocalizacion: "rubí" },
  { clave: "zafiro", nombre: "Zafiro", gen: 3, region: "Hoenn", spinoff: false, claveLocalizacion: "zafiro" },
  { clave: "esmeralda", nombre: "Esmeralda", gen: 3, region: "Hoenn", spinoff: false, claveLocalizacion: "esmeralda" },
  { clave: "rojofuego", nombre: "Rojo Fuego", gen: 3, region: "Kanto", spinoff: false, claveLocalizacion: "rojofuego" },
  { clave: "verdehoja", nombre: "Verde Hoja", gen: 3, region: "Kanto", spinoff: false, claveLocalizacion: "verdehoja" },
  { clave: "diamante", nombre: "Diamante", gen: 4, region: "Sinnoh", spinoff: false, claveLocalizacion: "diamante" },
  { clave: "perla", nombre: "Perla", gen: 4, region: "Sinnoh", spinoff: false, claveLocalizacion: "perla" },
  { clave: "platino", nombre: "Platino", gen: 4, region: "Sinnoh", spinoff: false, claveLocalizacion: "platino" },
  { clave: "heartgold", nombre: "Oro HeartGold", gen: 4, region: "Johto", spinoff: false, claveLocalizacion: "oro heartgold" },
  { clave: "soulsilver", nombre: "Plata SoulSilver", gen: 4, region: "Johto", spinoff: false, claveLocalizacion: "plata soulsilver" },
  { clave: "negro", nombre: "Negro", gen: 5, region: "Teselia", spinoff: false, claveLocalizacion: "negro" },
  { clave: "blanco", nombre: "Blanco", gen: 5, region: "Teselia", spinoff: false, claveLocalizacion: "blanco" },
  { clave: "negro2", nombre: "Negro 2", gen: 5, region: "Teselia", spinoff: false, claveLocalizacion: "negro 2" },
  { clave: "blanco2", nombre: "Blanco 2", gen: 5, region: "Teselia", spinoff: false, claveLocalizacion: "blanco 2" },
  { clave: "colosseum", nombre: "Pokémon Colosseum", gen: 3, region: "Aura", spinoff: true, claveLocalizacion: null },
  { clave: "xd", nombre: "Pokémon XD: Tempestad Oscura", gen: 3, region: "Aura", spinoff: true, claveLocalizacion: null },
  { clave: "battle-revolution", nombre: "Pokémon Battle Revolution", gen: 4, region: null, spinoff: true, claveLocalizacion: null },
]

// El orden de cada array es el orden de las columnas Sí/No de TP/Entrada.
export const ABREVIATURAS: Readonly<Record<string, readonly ClaveJuego[]>> = {
  RA: ["rojo", "azul"],
  RAA: ["rojo", "azul", "amarillo"],
  RAAm: ["rojo", "azul", "amarillo"],
  Am: ["amarillo"],
  OPC: ["oro", "plata", "cristal"],
  OP: ["oro", "plata"],
  RZE: ["rubi", "zafiro", "esmeralda"],
  RZ: ["rubi", "zafiro"],
  E: ["esmeralda"],
  RFVH: ["rojofuego", "verdehoja"],
  RfVh: ["rojofuego", "verdehoja"],
  Rf: ["rojofuego"],
  Vh: ["verdehoja"],
  DPPt: ["diamante", "perla", "platino"],
  DP: ["diamante", "perla"],
  Pt: ["platino"],
  HGSS: ["heartgold", "soulsilver"],
  NB: ["negro", "blanco"],
  N2B2: ["negro2", "blanco2"],
}

export function juegosDeAbreviatura(abbr: string): readonly ClaveJuego[] | null {
  return Object.hasOwn(ABREVIATURAS, abbr) ? ABREVIATURAS[abbr] : null
}

export function juego(clave: ClaveJuego): Juego {
  const j = JUEGOS.find((x) => x.clave === clave)
  if (!j) throw new Error(`Juego desconocido: ${clave}`)
  return j
}
