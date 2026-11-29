import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { ABREVIATURAS, JUEGOS } from "../../data/juegos"
import { DIR_CACHE } from "./client"
import type { PaginaCache } from "./client"
import { plantillas } from "./wikitext"

type PaginaConTexto = Extract<PaginaCache, { wikitext: string }>

type Origen = "TP/Entrada" | "TP/Encabezado" | "imagen" | "Localización"

export interface Censo {
  paginas: number
  plantillas: {
    nombre: string
    usos: number
    paginas: number
    posicionales: Record<number, number>
    nombrados: Record<string, number>
  }[] // por usos desc
  desconocidas: { abreviatura: string; origen: Origen; usos: number; ejemplos: string[] }[]
}

const CLAVES_LOCALIZACION = new Set(JUEGOS.map((j) => j.claveLocalizacion).filter((c) => c !== null))

export function censar(paginas: Iterable<PaginaConTexto>): Censo {
  const porNombre = new Map<string, Censo["plantillas"][number]>()
  const desconocidas = new Map<string, Censo["desconocidas"][number]>()
  let total = 0

  for (const pagina of paginas) {
    total++
    const vistas = new Set<string>()

    const anotar = (abreviatura: string, origen: Origen) => {
      if (Object.hasOwn(ABREVIATURAS, abreviatura)) {
        return
      }
      const clave = `${origen}\n${abreviatura}`
      let fila = desconocidas.get(clave)
      if (!fila) {
        fila = { abreviatura, origen, usos: 0, ejemplos: [] }
        desconocidas.set(clave, fila)
      }
      fila.usos++
      if (fila.ejemplos.length < 3 && !fila.ejemplos.includes(pagina.titulo)) {
        fila.ejemplos.push(pagina.titulo)
      }
    }

    for (const p of plantillas(pagina.wikitext)) {
      let fila = porNombre.get(p.nombre)
      if (!fila) {
        fila = { nombre: p.nombre, usos: 0, paginas: 0, posicionales: {}, nombrados: {} }
        porNombre.set(p.nombre, fila)
      }
      fila.usos++
      if (!vistas.has(p.nombre)) {
        vistas.add(p.nombre)
        fila.paginas++
      }
      const n = p.posicionales.length
      fila.posicionales[n] = (fila.posicionales[n] ?? 0) + 1
      const claves = Object.keys(p.nombrados)
      for (const k of claves) {
        fila.nombrados[k] = (fila.nombrados[k] ?? 0) + 1
      }

      if (p.nombre.startsWith("TP/Entrada ")) {
        anotar(p.nombre.slice("TP/Entrada ".length), "TP/Entrada")
      }
      if (p.nombre.startsWith("TP/Encabezado")) {
        for (const k of claves) {
          if (p.nombrados[k] === "Sí") {
            anotar(k, "TP/Encabezado")
          }
        }
      }
      for (const k of claves) {
        const m = /^imagen (.+)$/.exec(k)
        if (m) {
          anotar(m[1], "imagen")
        }
      }
      if (p.nombre === "Localización") {
        for (const k of claves) {
          if (k !== "generación" && !CLAVES_LOCALIZACION.has(k)) {
            anotar(k, "Localización")
          }
        }
      }
    }
  }

  return {
    paginas: total,
    plantillas: [...porNombre.values()].sort((a, b) => b.usos - a.usos || a.nombre.localeCompare(b.nombre, "es")),
    desconocidas: [...desconocidas.values()].sort((a, b) => b.usos - a.usos || a.abreviatura.localeCompare(b.abreviatura)),
  }
}

const celda = (s: string) => s.replace(/\|/g, "\\|")

export function censoMarkdown(c: Censo): string {
  const filasDesconocidas = c.desconocidas.map(
    (d) => `| ${celda(d.abreviatura)} | ${d.origen} | ${d.usos} | ${celda(d.ejemplos.join(", "))} |`,
  )
  const filasPlantillas = c.plantillas.map((p) => {
    const posicionales = Object.entries(p.posicionales)
      .sort((a, b) => b[1] - a[1] || Number(b[0]) - Number(a[0]))
      .map(([n, veces]) => `${n}×${veces}`)
      .join(", ")
    const nombrados = Object.entries(p.nombrados)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es"))
      .slice(0, 10)
      .map(([k]) => k)
      .join(", ")
    return `| ${celda(p.nombre)} | ${p.usos} | ${p.paginas} | ${celda(posicionales)} | ${celda(nombrados)} |`
  })
  return [
    "# Censo de plantillas",
    "",
    `Páginas: ${c.paginas} · Plantillas distintas: ${c.plantillas.length} · Abreviaturas desconocidas: ${c.desconocidas.length}`,
    "",
    "## Abreviaturas desconocidas",
    "",
    "| Abreviatura | Origen | Usos | Ejemplos |",
    "|---|---|---|---|",
    ...filasDesconocidas,
    "",
    "## Plantillas",
    "",
    "| Plantilla | Usos | Páginas | Posicionales | Nombrados |",
    "|---|---|---|---|---|",
    ...filasPlantillas,
    "",
  ].join("\n")
}

export async function leerPaginasCacheadas(dirCache: string = DIR_CACHE): Promise<PaginaConTexto[]> {
  const dir = path.join(dirCache, "paginas")
  let nombres: string[]
  try {
    nombres = await readdir(dir)
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") {
      return []
    }
    throw e
  }
  const paginas: PaginaConTexto[] = []
  for (const nombre of nombres.filter((n) => n.endsWith(".json")).sort()) {
    const pagina = JSON.parse(await readFile(path.join(dir, nombre), "utf8")) as PaginaCache
    if ("wikitext" in pagina) {
      paginas.push(pagina)
    }
  }
  return paginas
}
