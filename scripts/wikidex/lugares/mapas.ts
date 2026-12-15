import { ABREVIATURAS, JUEGOS, juego, type ClaveJuego } from "../../../data/juegos"
import type { PlantaMapa } from "../../../data/tipos"
import type { Cliente, ConsultasArchivos, InfoArchivo } from "../client"
import { normalizar, ORDINALES } from "../comun"
import { REGION_JUEGOS } from "./comun"

type Senal = "nombre" | "capturas" | "region-gen" | "region"
const nombres = [...JUEGOS].sort((a, b) => b.nombre.length - a.nombre.length)
const tokens = new Map<string, readonly ClaveJuego[]>([
  ...Object.entries(ABREVIATURAS).map(([sigla, claves]) => [normalizar(sigla), claves] as const),
  ...nombres.map(({ nombre, clave }) => [normalizar(nombre), [clave]] as const),
  ["c", ["cristal"]], ["version negra", ["negro"]], ["version blanca", ["blanco"]],
  ["bw", ["negro", "blanco"]], ["b2w2", ["negro2", "blanco2"]], ["b2n2", ["negro2", "blanco2"]], ["n2", ["negro2"]], ["b2", ["blanco2"]], ["n", ["negro"]], ["b", ["blanco"]],
  // Remakes y juegos posteriores: el archivo no vale para ningún juego nuestro.
  ...["roza", "dbpr", "lgpe", "xy", "usul"].map(t => [t, []] as const),
])
const PALABRA_JUEGO = new Set(JUEGOS.map(j => normalizar(j.nombre)).filter(n => !n.includes(" ")))
const POSTERIORES = /rubi omega|zafiro alfa|diamante brillante|perla reluciente|let.?s go|ultrasol|ultraluna|espada|escudo|escarlata|purpura/

// Primero los nombres largos para que «Oro HeartGold» no cuente también como «Oro».
const patronJuego = new RegExp(
  "(?<![^ ()-])(" + [...tokens.keys()].sort((a, b) => b.length - a.length)
    .map(t => t.replaceAll(" ", "[ -]")).join("|") + ")(?=$|[ ()-])", "g",
)

function base(archivo: string) {
  return archivo.normalize("NFC").replace(/^Archivo:/i, "").replace(/\.[^.]+$/, "")
    .replace(/[_\s]+/g, " ").trim()
}

function separarJuegos(texto: string) {
  const claves = new Set<ClaveJuego>()
  const forma = normalizar(texto)
  let resto = ""
  let inicio = 0
  let posterior = false
  for (const m of forma.matchAll(patronJuego)) {
    const fin = m.index + m[0].length
    if (m[0].length === 1 && fin !== forma.length && !(forma[m.index - 1] === "(" && forma[fin] === ")")) continue
    // «Encuentro con Rojo», «Rojo en el Monte Plateado»: es el personaje, no el juego.
    if (PALABRA_JUEGO.has(m[0]) && (/(?:^|[ (-])(?:con|y|a)[ -]$/.test(forma.slice(0, m.index)) ||
        /^[ -]en[ -]/.test(forma.slice(fin)))) continue
    const juegos = tokens.get(m[0].replaceAll("-", " "))!
    if (!juegos.length) posterior = true
    for (const clave of juegos) claves.add(clave)
    // Se recorta el original para conservar las tildes de la planta.
    resto += texto.slice(inicio, m.index) + " "
    inicio = fin
  }
  return { claves, posterior, resto: (resto + texto.slice(inicio)).replace(/\(\s*\)/g, " ").trim() }
}

function categoria(texto: string) {
  return normalizar(texto).replace(/^categoria:/, "")
}

// Kanto también sale en Oro, Plata, Cristal y HGSS, aunque su región en JUEGOS sea Johto.
function delaRegion(region: string): readonly ClaveJuego[] {
  return region === "aura" ? [] : REGION_JUEGOS[region as keyof typeof REGION_JUEGOS] ?? []
}

function enOrden(claves: Set<ClaveJuego>) {
  return JUEGOS.map(j => j.clave).filter(c => claves.has(c))
}

export function juegosDeArchivo(archivo: string, categorias: string[]): {
  juegos: ClaveJuego[]; senal: Senal
} | null {
  const { claves, posterior } = separarJuegos(base(archivo))
  const textos = categorias.map(categoria)
  if (posterior || textos.some(t => t.startsWith("capturas de pokemon ") && POSTERIORES.test(t))) return null
  if (claves.size) return { juegos: enOrden(claves), senal: "nombre" }
  // «Zona Safari de Kanto en la segunda generación.png»: la generación del nombre y la región de la categoría.
  const genNombre = ORDINALES[normalizar(base(archivo)).match(/\b(\w+) generacion\b/)?.[1] ?? ""]
  if (genNombre) {
    const regiones = textos.map(t => t.match(/ de (kanto|johto|hoenn|sinnoh|teselia)\b/)?.[1]).filter(Boolean)
    const juegos = enOrden(new Set(regiones.flatMap(r => delaRegion(r!)).filter(j => juego(j).gen === genNombre)))
    if (juegos.length) return { juegos, senal: "region-gen" }
  }

  for (let texto of textos) {
    if (!texto.startsWith("capturas de pokemon ")) continue
    for (const { nombre, clave } of nombres) {
      texto = texto.replace(new RegExp("\\b" + normalizar(nombre) + "\\b", "g"), () => {
        claves.add(clave)
        return " "
      })
    }
  }
  if (claves.size) return { juegos: enOrden(claves), senal: "capturas" }

  const regiones = new Set<string>()
  for (const texto of textos) {
    const m = texto.match(/ de (\w+) de la (\w+) generacion$/)
    if (m) {
      for (const j of delaRegion(m[1])) if (juego(j).gen === ORDINALES[m[2]]) claves.add(j)
    }
    const region = texto.match(/^mapas de .+ de (\w+)$/)?.[1]
    if (region) regiones.add(region)
  }
  if (claves.size) return { juegos: enOrden(claves), senal: "region-gen" }
  const juegos = enOrden(new Set([...regiones].flatMap(delaRegion)))
  return juegos.length ? { juegos, senal: "region" } : null
}

export function nombresDeLugar(titulo: string): string[] {
  const variantes = new Set([titulo])
  for (const parte of titulo.split("/")) {
    variantes.add(parte.trim())
    variantes.add(parte.replace(/\s*\([^()]*\)\s*$/, "").trim())
  }
  return [...variantes]
}

export function plantaDeArchivo(archivo: string, nombresLugar: string[]): string | null {
  let texto = base(archivo)
  const forma = normalizar(texto)
  for (const nombre of nombresLugar.map(normalizar).sort((a, b) => b.length - a.length)) {
    const i = forma.indexOf(nombre)
    if (i < 0 || (i && !/[ ()-]/.test(forma[i - 1]))) continue
    const fin = i + nombre.length
    if (fin < forma.length && !/[ ()-]/.test(forma[fin])) continue
    texto = (texto.slice(0, i) + " " + texto.slice(fin)).replace(/\s+/g, " ").trim()
    break
  }
  // También sobran las palabras sueltas del nombre: «Escondite Rocket S1» en el Escondite Team Rocket.
  const delLugar = new Set(nombresLugar.flatMap(n => normalizar(n).split(/[^a-z0-9ñ]+/))
    .filter(p => p.length > 2 && !/^\d+$/.test(p)))
  const palabras = separarJuegos(texto).resto.replace(/[()]|-(?!\d)/g, " ").split(/\s+/)
    // «Zona 1» se queda entera aunque «zona» sea del nombre del lugar.
    .filter((p, k, todas) => p && (!delLugar.has(normalizar(p)) || /^\d+$/.test(todas[k + 1] ?? "")) &&
      !/^(de|del|la|el|los|las|al|en)$/i.test(p))
  const i = palabras.findIndex((p, k) => /^(pb|[ps]\d+|-\d+)$/i.test(p) ||
    (/^planta$/i.test(p) && /^baja$/i.test(palabras[k + 1] ?? "")))
  if (i >= 0) {
    // Lo que va antes de la planta es otro nombre del lugar («Mazmorra Rara P1»).
    const [piso, ...resto] = palabras.slice(i)
    const n = piso.match(/\d+/)?.[0]
    const etiqueta = /^planta$/i.test(piso) ? (resto.shift(), "Planta baja")
      : /^pb$/i.test(piso) ? "Planta baja" : /^p/i.test(piso) ? "Planta " + n : "Sótano " + n
    return [etiqueta, ...resto].join(" ")
  }
  const planta = palabras.join(" ")
  return planta ? planta[0].toUpperCase() + planta.slice(1) : null
}

function tituloDeMapa(archivo: string) {
  const { resto } = separarJuegos(base(archivo))
  const texto = normalizar(resto)
    .replace(/\(\d+\)|-\d+\b/g, " ")
    .replace(/(?<![^ ()-])(?:planta (?:baja|\d+)|sotano \d+|pb|[psb]\d+|exterior|interior|entrada|winter|invierno|verano|despues)(?=$|[ ()-])/g, " ")
    .replace(/\(\s*\)/g, " ")
    .replace(/(?:^| )-+|-+(?= |$)/g, " ")
  const partes: string[] = []
  for (const token of texto.trim().split(/\s+/)) {
    // El número de ruta identifica el lugar, no una variante de la imagen.
    if (/^\d+$/.test(token) && partes.at(-1) !== "ruta") continue
    partes.push(token)
  }
  return partes.join(" ")
}

type Lugar = { slug: string; titulo: string; regiones: string[] }

export function casarConLugar(
  archivo: string, info: Pick<InfoArchivo, "categorias" | "usadoEn">, lugares: Lugar[],
): { slug: string; por: "uso" | "nombre" } | "ambiguo" | null {
  const titulo = tituloDeMapa(archivo)
  let usos = lugares.filter(l => info.usadoEn.includes(l.titulo))
  if (usos.length > 1) {
    // Varias páginas usan el archivo: gana la que comparte más palabras con su nombre.
    const palabras = new Set(titulo.split(" "))
    const comunes = (l: Lugar) => Math.max(...nombresDeLugar(l.titulo).map(n =>
      normalizar(n).split(/[^a-z0-9ñ]+/).filter(p => p.length > 2 && palabras.has(p)).length))
    const mejor = Math.max(...usos.map(comunes))
    usos = usos.filter(l => comunes(l) === mejor)
  }
  if (usos.length > 1) return "ambiguo"
  if (usos.length) return { slug: usos[0].slug, por: "uso" }

  const regiones = info.categorias.map(c => categoria(c)
    .match(/^mapas .*de (kanto|johto|hoenn|sinnoh|teselia)(?: de la \w+ generacion)?$/)?.[1])
  const coincidencias = lugares.filter(l =>
    l.regiones.some(r => regiones.includes(normalizar(r))) &&
    nombresDeLugar(l.titulo).some(n => normalizar(n) === titulo))
  if (coincidencias.length > 1) return "ambiguo"
  return coincidencias.length ? { slug: coincidencias[0].slug, por: "nombre" } : null
}

function orden(planta: string | null): [number, number] {
  if (planta === null) return [0, 0]
  const entrada = ["Planta baja", "Entrada", "Interior"].findIndex(e => planta.startsWith(e))
  if (entrada >= 0) return [0, entrada + 1]
  const m = planta.match(/^(Planta|Sótano) (\d+)\b/)
  return m ? [m[1] === "Planta" ? 1 : 2, Number(m[2])] : [3, 0]
}

export function ordenarPlantas(p: PlantaMapa[]): PlantaMapa[] {
  return [...p].sort((a, b) => {
    const [grupoA, numeroA] = orden(a.planta)
    const [grupoB, numeroB] = orden(b.planta)
    return grupoA - grupoB || numeroA - numeroB ||
      (a.planta ?? "").localeCompare(b.planta ?? "", "es", { numeric: true })
  })
}

export function juegoMasCercano(j: ClaveJuego, candidatos: ClaveJuego[]): ClaveJuego | null {
  const { region, gen } = juego(j)
  return JUEGOS.filter(x => x.region === region && candidatos.includes(x.clave))
    .sort((a, b) => Math.abs(a.gen - gen) - Math.abs(b.gen - gen) || b.gen - a.gen)[0]?.clave ?? null
}

export interface ArchivoMapa extends InfoArchivo { archivo: string }

const excluir = /Localizaci|Mapas de regiones|Alola|Kalos|Galar|Paldea|Hisui|Archi7|Luminalia|Biodomo|Mundo misterioso|Almia|Oblivia|Archipiélago|sexta generación|séptima generación|octava generación/i

export async function inventarioMapas(cliente: Cliente | ConsultasArchivos): Promise<ArchivoMapa[]> {
  if (!cliente.archivosDeCategoria || !cliente.infoArchivos) {
    throw new Error("El cliente no admite consultas de archivos")
  }
  const categorias = new Set(["Mapas"])
  const archivos = new Set<string>()
  // El iterador del Set visita también las subcategorías que se añaden durante el recorrido.
  for (const nombre of categorias) {
    const datos = await cliente.archivosDeCategoria(nombre)
    for (const sub of datos.subcategorias) if (!excluir.test(sub)) categorias.add(sub)
    for (const archivo of datos.archivos) archivos.add(archivo)
  }
  const info = await cliente.infoArchivos([...archivos])
  return Array.from(info, ([archivo, datos]) => ({ archivo, ...datos }))
}
