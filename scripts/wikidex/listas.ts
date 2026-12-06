import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import type { Cliente } from "./client"

export type Entidad = "pokemon" | "movimientos" | "objetos" | "lugares" | "eventos"

export const ENTIDADES: readonly Entidad[] = ["pokemon", "movimientos", "objetos", "lugares", "eventos"]

const GEN = ["primera", "segunda", "tercera", "cuarta", "quinta"]
const REGIONES = ["Kanto", "Johto", "Hoenn", "Sinnoh", "Teselia"]
const TIPOS_LUGAR = [
  "Rutas",
  "Ciudades",
  "Pueblos",
  "Bosques",
  "Cuevas y montañas",
  "Edificios",
  "Islas",
  "Otros lugares",
  "Gimnasios",
]

export const CATEGORIAS: Readonly<Record<Exclude<Entidad, "eventos">, readonly string[]>> = {
  pokemon: GEN.map((g) => `Pokémon de ${g} generación`),
  movimientos: GEN.map((g) => `Movimientos de ${g} generación`),
  objetos: [...GEN.map((g) => `Objetos introducidos en la ${g} generación`), "MT", "MO"],
  lugares: [
    ...REGIONES.flatMap((region) => TIPOS_LUGAR.map((tipo) => `${tipo} de ${region}`)),
    "Lugares de Aura",
  ],
}

export const EVENTOS: readonly string[] = [
  "Lista de eventos de la tercera generación",
  "Lista de eventos de la cuarta generación",
  "Lista de eventos de la quinta generación",
]

export const RUTA_LISTAS = path.resolve(process.cwd(), ".wikidex-cache/listas.json")

// rutaListas e rutaInforme existen solo para que los tests no escriban en el repo.
export async function construirListas(
  cliente: Cliente,
  op: { refrescar?: boolean; rutaListas?: string; rutaInforme?: string } = {},
): Promise<Record<Entidad, string[]>> {
  const listas: Record<Entidad, string[]> = { pokemon: [], movimientos: [], objetos: [], lugares: [], eventos: [] }
  const porCategoria: Record<string, number> = {}

  for (const entidad of ENTIDADES) {
    if (entidad === "eventos") {
      listas.eventos = [...EVENTOS]
      continue
    }
    const titulos = new Set<string>()
    for (const categoria of CATEGORIAS[entidad]) {
      const miembros = await cliente.miembrosCategoria(categoria, { refrescar: op.refrescar })
      porCategoria[categoria] = miembros.length
      for (const m of miembros) {
        titulos.add(m)
      }
    }
    listas[entidad] = [...titulos].sort((a, b) => a.localeCompare(b, "es"))
  }

  const rutaListas = op.rutaListas ?? RUTA_LISTAS
  const rutaInforme = op.rutaInforme ?? path.resolve(process.cwd(), "data-report/listas.md")
  await mkdir(path.dirname(rutaListas), { recursive: true })
  await writeFile(rutaListas, JSON.stringify({ listas, porCategoria }, null, 2))
  await mkdir(path.dirname(rutaInforme), { recursive: true })
  await writeFile(rutaInforme, listasMarkdown(listas, porCategoria))
  return listas
}

export async function leerListas(): Promise<Record<Entidad, string[]>> {
  let crudo: string
  try {
    crudo = await readFile(RUTA_LISTAS, "utf8")
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") {
      throw new Error("Primero ejecuta: npm run data:wikidex -- listas")
    }
    throw e
  }
  return (JSON.parse(crudo) as { listas: Record<Entidad, string[]> }).listas
}

export function listasMarkdown(listas: Record<Entidad, string[]>, porCategoria: Record<string, number>): string {
  const filasEntidad = ENTIDADES.map((e) => `| ${e} | ${listas[e].length} |`)
  const filasCategoria = Object.entries(porCategoria).map(([categoria, n]) => `| ${categoria} | ${n} |`)
  return [
    "# Listas de páginas",
    "",
    "| Entidad | Páginas |",
    "|---|---|",
    ...filasEntidad,
    "",
    "| Categoría | Páginas |",
    "|---|---|",
    ...filasCategoria,
    "",
  ].join("\n")
}
