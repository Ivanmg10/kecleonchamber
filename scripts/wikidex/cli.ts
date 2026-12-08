import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import { parseArgs } from "node:util"
import { censar, censoMarkdown, leerPaginasCacheadas } from "./censo"
import { crearCliente } from "./client"
import { registrarComprobaciones } from "./comprobaciones"
import { extraerEventos } from "./eventos/extraer"
import { ejecutarGate } from "./gate"
import { extraerLugares } from "./lugares/extraer"
import { construirListas, ENTIDADES, leerListas } from "./listas"
import type { Entidad } from "./listas"
import { extraerObjetos } from "./objetos/extraer"
import { extraerPokemon } from "./pokemon/extraer"
import { descargarListado } from "./sprites/listado"

const USO =
  'Uso: npm run data:wikidex -- <listas|descargar|censo|gate|pokemon|lugares|objetos|eventos|sprites> [--entidad <pokemon|movimientos|objetos|lugares|eventos>] [--refrescar "Título"]... [--sin-modelos] [--sin-imagenes]'

async function ordenListas(): Promise<void> {
  const cliente = crearCliente()
  const listas = await construirListas(cliente)
  for (const entidad of ENTIDADES) {
    console.log(`${entidad}: ${listas[entidad].length} páginas`)
  }
  console.log("Escrito data-report/listas.md")
  console.log(`peticiones a WikiDex: ${cliente.peticiones()}`)
}

async function ordenDescargar(entidad: Entidad | undefined, refrescar: string[]): Promise<void> {
  const listas = await leerListas()
  const entidades = entidad ? [entidad] : ENTIDADES
  const titulos = [...new Set(entidades.flatMap((e) => listas[e]))]
  const cliente = crearCliente({
    alProgresar: (hechos, total, lote, lotes) => {
      console.log(`lote ${lote}/${lotes} · ${hechos}/${total} páginas`)
    },
  })
  const paginas = await cliente.obtenerPaginas(titulos, { refrescar: new Set(refrescar) })
  const inexistentes = [...paginas.values()].filter((p) => "falta" in p).map((p) => p.pedido)
  const enCache = cliente.deCache()
  const descargadas = Math.max(0, paginas.size - enCache - inexistentes.length)
  console.log(`descargadas: ${descargadas} · en caché: ${enCache} · no existen: ${inexistentes.length}`)
  if (inexistentes.length > 0) {
    console.log("No existen en WikiDex:")
    for (const t of inexistentes.slice(0, 20)) {
      console.log(`  - ${t}`)
    }
  }
  console.log(`peticiones a WikiDex: ${cliente.peticiones()}`)
}

async function ordenCenso(): Promise<void> {
  const paginas = await leerPaginasCacheadas()
  const censo = censar(paginas)
  const ruta = path.resolve(process.cwd(), "data-report/censo.md")
  await mkdir(path.dirname(ruta), { recursive: true })
  await writeFile(ruta, censoMarkdown(censo))
  console.log(
    `Escrito data-report/censo.md · ${censo.paginas} páginas · ${censo.plantillas.length} plantillas · ${censo.desconocidas.length} abreviaturas desconocidas`,
  )
}

async function ordenGate(): Promise<void> {
  registrarComprobaciones()
  if ((await ejecutarGate()) > 0) {
    process.exitCode = 1
  }
}

async function ordenPokemon(sinModelos: boolean, refrescar: string[]): Promise<void> {
  const r = await extraerPokemon({ sinModelos, refrescar })
  console.log(`Escrito data/ (${r.pokemon} Pokémon, ${r.movimientos} movimientos)`)
  console.log(`peticiones a WikiDex: ${r.peticiones}`)
}

async function ordenLugares(sinImagenes: boolean, refrescar: string[]): Promise<void> {
  await extraerLugares({ sinImagenes, refrescar })
}

async function ordenEventos(sinModelos: boolean, refrescar: string[]): Promise<void> {
  await extraerEventos({ sinModelos, refrescar })
}

async function ordenObjetos(sinModelos: boolean, refrescar: string[]): Promise<void> {
  await extraerObjetos({ sinModelos, refrescar })
}

async function main(): Promise<void> {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      entidad: { type: "string" },
      refrescar: { type: "string", multiple: true },
      "sin-modelos": { type: "boolean" },
      "sin-imagenes": { type: "boolean" },
    },
  })
  const orden = positionals[0]
  if (orden !== "listas" && orden !== "descargar" && orden !== "censo" && orden !== "gate" && orden !== "pokemon" && orden !== "lugares" && orden !== "objetos" && orden !== "eventos" && orden !== "sprites") {
    console.log(USO)
    process.exitCode = 1
    return
  }
  let entidad: Entidad | undefined
  if (values.entidad !== undefined) {
    const encontrada = ENTIDADES.find((e) => e === values.entidad)
    if (!encontrada) {
      console.log(`Entidad desconocida: ${values.entidad}`)
      process.exitCode = 1
      return
    }
    entidad = encontrada
  }

  if (orden === "listas") {
    await ordenListas()
  } else if (orden === "descargar") {
    await ordenDescargar(entidad, values.refrescar ?? [])
  } else if (orden === "censo") {
    await ordenCenso()
  } else if (orden === "pokemon") {
    await ordenPokemon(values["sin-modelos"] ?? false, values.refrescar ?? [])
  } else if (orden === "lugares") {
    await ordenLugares(values["sin-imagenes"] ?? false, values.refrescar ?? [])
  } else if (orden === "eventos") {
    await ordenEventos(values["sin-modelos"] ?? false, values.refrescar ?? [])
  } else if (orden === "objetos") {
    await ordenObjetos(values["sin-modelos"] ?? false, values.refrescar ?? [])
  } else if (orden === "sprites") {
    const { pokeapi, showdown } = await descargarListado()
    console.log(`PokeAPI: ${pokeapi.items.length} en items y ${pokeapi.gen5.length} en gen5 · Showdown: ${showdown.length} entrenadores`)
  } else {
    await ordenGate()
  }
}

main().catch((e: unknown) => {
  console.error(`Error: ${e instanceof Error ? e.message : String(e)}`)
  process.exitCode = 1
})
