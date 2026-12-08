export type Tema = "oscuro" | "claro"

const SUPERFICIES = ["ground", "panel", "panel2", "rule"] as const
const ACENTOS = ["ed", "ed-ink", "ed-text", "ed-wash"] as const
const NOMBRES_TOKENS = [...SUPERFICIES, "ink", "mut", ...ACENTOS] as const
const TEMAS = ["oscuro", "claro"] as const

export type Tokens = Record<(typeof NOMBRES_TOKENS)[number], string>
export type Par = { texto: keyof Tokens; fondo: keyof Tokens; minimo: number }

export const PARES: Par[] = [
  { texto: "ink", fondo: "ground", minimo: 4.5 },
  { texto: "ink", fondo: "panel", minimo: 4.5 },
  { texto: "ink", fondo: "panel2", minimo: 4.5 },
  { texto: "ink", fondo: "ed-wash", minimo: 4.5 },
  { texto: "mut", fondo: "ground", minimo: 4.5 },
  { texto: "mut", fondo: "panel", minimo: 4.5 },
  { texto: "mut", fondo: "panel2", minimo: 4.5 },
  { texto: "mut", fondo: "ed-wash", minimo: 4.5 },
  { texto: "ed-text", fondo: "ground", minimo: 4.5 },
  { texto: "ed-text", fondo: "panel", minimo: 4.5 },
  { texto: "ed-text", fondo: "ed-wash", minimo: 5.4 },
  { texto: "ed-ink", fondo: "ed", minimo: 4.7 },
  { texto: "ed", fondo: "panel", minimo: 4.2 },
]

function normalizarHex(hex: string): string {
  if (!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) throw new Error("Color hex no válido " + hex)
  return (hex.length === 4 ? "#" + hex.slice(1).replace(/./g, "$&$&") : hex).toLowerCase()
}

function srgbLineal(hex: string): [number, number, number] {
  const normalizado = normalizarHex(hex)
  const canal = (inicio: number) => {
    const valor = parseInt(normalizado.slice(inicio, inicio + 2), 16) / 255
    return valor <= 0.04045 ? valor / 12.92 : ((valor + 0.055) / 1.055) ** 2.4
  }
  return [canal(1), canal(3), canal(5)]
}

function luminancia(hex: string): number {
  const [rojo, verde, azul] = srgbLineal(hex)
  return 0.2126 * rojo + 0.7152 * verde + 0.0722 * azul
}

export function contraste(a: string, b: string): number {
  const primera = luminancia(a)
  const segunda = luminancia(b)
  return (Math.max(primera, segunda) + 0.05) / (Math.min(primera, segunda) + 0.05)
}

// Matrices de Björn Ottosson: https://bottosson.github.io/posts/oklab/#converting-from-linear-srgb-to-oklab
function cromaOklab(hex: string): [number, number] {
  const [rojo, verde, azul] = srgbLineal(hex)
  const l = Math.cbrt(0.4122214708 * rojo + 0.5363325363 * verde + 0.0514459929 * azul)
  const m = Math.cbrt(0.2119034982 * rojo + 0.6806995451 * verde + 0.1073969566 * azul)
  const s = Math.cbrt(0.0883024619 * rojo + 0.2817188376 * verde + 0.6299787005 * azul)
  return [
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  ]
}

function oklabAHex(luminosidad: number, a: number, b: number): string {
  const l = (luminosidad + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (luminosidad - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (luminosidad - 0.0894841775 * a - 1.2914855480 * b) ** 3
  const canales = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
  ]
  return "#" + canales.map(lineal => {
    const recortado = Math.max(0, Math.min(1, lineal))
    const srgb = recortado <= 0.0031308 ? 12.92 * recortado : 1.055 * recortado ** (1 / 2.4) - 0.055
    return Math.round(srgb * 255).toString(16).padStart(2, "0")
  }).join("")
}

function bloque(css: string, selector: RegExp, nombre: string): string {
  const contenido = css.match(selector)?.[1]
  if (contenido === undefined) throw new Error("Falta el bloque " + nombre)
  return contenido
}

function leerTokens<K extends keyof Tokens>(
  declaraciones: string,
  nombres: readonly K[],
  nombreBloque: string,
): Record<K, string> {
  return Object.fromEntries(nombres.map(nombre => {
    const hex = declaraciones.match(new RegExp("(?:^|;)\\s*--" + nombre + "\\s*:\\s*(#[0-9a-f]+)\\s*(?=;|$)", "i"))?.[1]
    if (!hex) throw new Error("Falta --" + nombre + " en " + nombreBloque)
    return [nombre, normalizarHex(hex)]
  })) as Record<K, string>
}

const RAIZ_OSCURA = /:root\s*\{([^{}]*)\}/
const RAIZ_CLARA = /:root\[data-theme="light"\]\s*\{([^{}]*)\}/
const COLOR_RELATIVO = /@supports\s*\(\s*color:\s*oklab\(from red l a b\)\s*\)\s*\{((?:[^{}]|\{[^{}]*\})*)\}/

function leerFormulas(contenido: string, tema: Tema) {
  const declaraciones = bloque(
    contenido, tema === "oscuro" ? RAIZ_OSCURA : RAIZ_CLARA, "@supports " + tema,
  )
  return SUPERFICIES.map(superficie => {
    const formula = new RegExp(
      "--" + superficie + ":oklab\\(from var\\(--ed\\) (\\d+(?:\\.\\d+)?) calc\\(a \\* (\\d+(?:\\.\\d+)?)\\) calc\\(b \\* \\2\\)\\);",
    )
    const partes = declaraciones.match(formula)
    if (!partes) throw new Error("Falta la fórmula de --" + superficie + " en @supports " + tema)
    return { superficie, luminosidad: Number(partes[1]), factor: Number(partes[2]) }
  })
}

export function paletas(css: string): Record<string, Record<Tema, Tokens>> {
  const sinComentarios = css.replace(/\/\*[\s\S]*?\*\//g, "")
  const soporte = sinComentarios.match(COLOR_RELATIVO)?.[1]
  const sinSoporte = sinComentarios.replace(COLOR_RELATIVO, "")
  const oscura = leerTokens(bloque(sinSoporte, RAIZ_OSCURA, ":root"), NOMBRES_TOKENS, ":root")
  const clara = {
    ...oscura,
    ...leerTokens(bloque(sinSoporte, RAIZ_CLARA, ':root[data-theme="light"]'), NOMBRES_TOKENS, ':root[data-theme="light"]'),
  }
  const ediciones = new Map<string, Partial<Record<Tema, string>>>()
  for (const [, claro, juego, declaraciones] of sinSoporte.matchAll(/:root(\[data-theme="light"\])?\[data-ed="([\w-]+)"\]\s*\{([^{}]*)\}/g)) {
    const temas = ediciones.get(juego) ?? {}
    temas[claro ? "claro" : "oscuro"] = declaraciones
    ediciones.set(juego, temas)
  }

  const porJuego: Record<string, Record<Tema, Tokens>> = Object.fromEntries(
    Array.from(ediciones, ([juego, temas]) => {
      const acentos = (tema: Tema) => {
        const nombre = juego + " " + tema
        const declaraciones = temas[tema]
        if (declaraciones === undefined) throw new Error("Falta el bloque de " + nombre)
        return leerTokens(declaraciones, ACENTOS, nombre)
      }
      return [juego, { oscuro: { ...oscura, ...acentos("oscuro") }, claro: { ...clara, ...acentos("claro") } }]
    }),
  )
  porJuego.esmeralda = { oscuro: oscura, claro: clara }

  if (soporte?.includes("oklab(from var(--ed)")) {
    for (const tema of TEMAS) {
      const formulas = leerFormulas(soporte, tema)
      for (const temas of Object.values(porJuego)) {
        const tokens = temas[tema]
        const [a, b] = cromaOklab(tokens.ed)
        for (const { superficie, luminosidad, factor } of formulas) {
          tokens[superficie] = oklabAHex(luminosidad, a * factor, b * factor)
        }
      }
    }
  }
  return porJuego
}

export function peoresCasos(css: string): { par: Par; tema: Tema; valor: number; juego: string }[] {
  const juegos = Object.entries(paletas(css))
  return PARES.flatMap(par => TEMAS.map(tema => {
    let peor = { par, tema, valor: Infinity, juego: "" }
    for (const [juego, temas] of juegos) {
      const tokens = temas[tema]
      const valor = contraste(tokens[par.texto], tokens[par.fondo])
      if (valor < peor.valor) peor = { par, tema, valor, juego }
    }
    return peor
  }))
}
