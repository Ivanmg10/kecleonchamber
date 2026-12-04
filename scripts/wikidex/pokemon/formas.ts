import { normalizar } from "../comun"

export interface FormaDef { slug: string; forma: string; pokeapi: string; claves: string[]; base: boolean }

function f(slug: string, forma: string, pokeapi: string, claves: string[], base = false): FormaDef {
  return { slug, forma, pokeapi, claves, base }
}

function avatar(x: string): FormaDef[] {
  return [
    f(x, "Forma avatar", `${x}-incarnate`, ["forma avatar"], true),
    f(`${x}-totem`, "Forma tótem", `${x}-therian`, ["forma totem"]),
  ]
}

// Nombres tal y como los escribe WikiDex. La primera de cada especie es la forma base.
export const FORMAS: Record<string, FormaDef[]> = {
  deoxys: [
    f("deoxys", "Forma normal", "deoxys-normal", ["forma normal"], true),
    f("deoxys-ataque", "Forma ataque", "deoxys-attack", ["forma ataque"]),
    f("deoxys-defensa", "Forma defensa", "deoxys-defense", ["forma defensa"]),
    f("deoxys-velocidad", "Forma velocidad", "deoxys-speed", ["forma velocidad"]),
  ],
  wormadam: [
    f("wormadam", "Tronco planta", "wormadam-plant", ["tronco planta", "planta"], true),
    f("wormadam-arena", "Tronco arena", "wormadam-sandy", ["tronco arena", "arena"]),
    f("wormadam-basura", "Tronco basura", "wormadam-trash", ["tronco basura", "basura"]),
  ],
  rotom: [
    f("rotom", "Rotom", "rotom", ["sin cambiar de forma", "primera forma"], true),
    f("rotom-calor", "Rotom Calor", "rotom-heat", ["calor"]),
    f("rotom-lavado", "Rotom Lavado", "rotom-wash", ["lavado"]),
    f("rotom-frio", "Rotom Frío", "rotom-frost", ["frio"]),
    f("rotom-ventilador", "Rotom Ventilador", "rotom-fan", ["ventilador"]),
    f("rotom-corte", "Rotom Corte", "rotom-mow", ["corte"]),
  ],
  giratina: [
    f("giratina", "Forma modificada", "giratina-altered", ["forma modificada"], true),
    f("giratina-origen", "Forma origen", "giratina-origin", ["forma origen"]),
  ],
  shaymin: [
    f("shaymin", "Forma tierra", "shaymin-land", ["forma tierra"], true),
    f("shaymin-cielo", "Forma cielo", "shaymin-sky", ["forma cielo"]),
  ],
  darmanitan: [
    f("darmanitan", "Modo normal", "darmanitan-standard", ["modo normal"], true),
    f("darmanitan-daruma", "Modo daruma", "darmanitan-zen", ["modo daruma"]),
  ],
  kyurem: [
    f("kyurem", "Kyurem", "kyurem", ["kyurem"], true),
    f("kyurem-blanco", "Kyurem blanco", "kyurem-white", ["kyurem blanco", "blanco"]),
    f("kyurem-negro", "Kyurem negro", "kyurem-black", ["kyurem negro", "negro"]),
  ],
  tornadus: avatar("tornadus"),
  thundurus: avatar("thundurus"),
  landorus: avatar("landorus"),
  meloetta: [
    f("meloetta", "Forma lírica", "meloetta-aria", ["forma lirica"], true),
    f("meloetta-danza", "Forma danza", "meloetta-pirouette", ["forma danza"]),
  ],
}

/** Rotom: el primer bloque `Características` es de `rotom` y el segundo de las cinco formas de electrodoméstico. */
export const STATS_POR_BLOQUE: Record<string, string[][]> = {
  rotom: [["rotom"], ["rotom-calor", "rotom-lavado", "rotom-frio", "rotom-ventilador", "rotom-corte"]],
}

/** La forma de `especie` cuyas claves aparecen en `texto`; si casan varias, la de la clave más larga. */
export function formaPorTexto(especie: string, texto: string): FormaDef | null {
  const t = normalizar(texto)
  let mejor: FormaDef | null = null
  let largo = 0
  for (const forma of FORMAS[especie] ?? []) {
    for (const c of forma.claves) {
      if (t.includes(c) && c.length > largo) {
        mejor = forma
        largo = c.length
      }
    }
  }
  return mejor
}
