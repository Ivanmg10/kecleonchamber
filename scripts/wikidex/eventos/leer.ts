import type { ClaveJuego } from "../../../data/juegos"
import type { FechaEvento, PokemonDeEvento, RegionEvento } from "../../../data/tipos"
import { limpiar, normalizar, numero } from "../comun"
import { juegosDeTitulo } from "../lugares/comun"
import { enlaces, plantillas, plantillasLlamadas, secciones } from "../wikitext"

export type FichaCruda = Omit<PokemonDeEvento, "slug" | "movimientos" | "origen"> & { movimientos: string[] }

export interface EventoCrudo {
  gen: 3 | 4 | 5
  nombre: string
  año: number | null
  juegos: ClaveJuego[] | null
  fechas: Record<RegionEvento, FechaEvento>
  descripcion: string
  descripcionCruda: string
  fichas: FichaCruda[]
  paginaDedicada: string | null
}

const JUEGOS_III = new Map<string, ClaveJuego[]>([
  ["rze", ["rubi", "zafiro", "esmeralda"]],
  ["rz", ["rubi", "zafiro"]],
  ["e", ["esmeralda"]],
  ["rfvh", ["rojofuego", "verdehoja"]],
  ["colo", ["colosseum"]],
])
const JUEGOS_IV: readonly ClaveJuego[] = ["diamante", "perla", "platino", "heartgold", "soulsilver"]
const JUEGOS_V: readonly ClaveJuego[] = ["negro", "blanco", "negro2", "blanco2"]

export function sinRefs(wikitexto: string): string {
  return wikitexto
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<ref\b[^>]*\/>/gi, "")
    .replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/gi, "")
}

function regionesDe(entreFichas: string): RegionEvento[] {
  const etiqueta = [...entreFichas.matchAll(/^;([^\n]*)/gm)].at(-1)?.[1] ?? ""
  const texto = normalizar(etiqueta)
  const regiones: RegionEvento[] = []
  if (texto.includes("japon")) regiones.push("japon")
  if (/america|estados unidos/.test(texto)) regiones.push("america")
  if (/europa|paises bajos/.test(texto)) regiones.push("europa")
  return regiones
}

function sexoDe(texto: string): FichaCruda["sexo"] {
  switch (limpiar(texto)) {
    case "♂/♀": return "ambos"
    case "♂": return "macho"
    case "♀": return "hembra"
    default: return null
  }
}

function limpiarLista(texto: string): string[] {
  return texto.split(/<br\s*\/?>/gi).map(limpiar).filter(Boolean)
}

function movimientoDe(texto: string): string {
  const [nombreHaEs] = plantillasLlamadas(texto, "NombreHaEs")
  return limpiar(nombreHaEs?.posicionales[1] ?? texto)
}

export function leerFichas(texto: string, nombreEvento: string): FichaCruda[] {
  const sinReferencias = sinRefs(texto)
  const eventoVariocolor = normalizar(nombreEvento).includes("variocolor")
  let finAnterior = 0
  return plantillasLlamadas(sinReferencias, "Ficha Pokémon de evento").map(({ nombrados, inicio, fin }) => {
    const campo = (clave: string) => nombrados[clave] ?? ""
    const regiones = regionesDe(sinReferencias.slice(finAnterior, inicio))
    finAnterior = fin
    return {
      nombre: limpiar(campo("Pokémon")),
      regiones,
      variocolor: eventoVariocolor || normalizar(campo("sprite")).includes("variocolor"),
      nivel: numero(campo("nivel")),
      nivelTexto: limpiar(campo("nivel")),
      sexo: sexoDe(campo("sexo")),
      ball: limpiar(campo("ball")) || null,
      objeto: limpiar(campo("objeto")) || null,
      eo: limpiarLista(campo("EO")),
      id: limpiarLista(campo("ID")),
      naturaleza: limpiar(campo("naturaleza")) || null,
      habilidad: limpiar(campo("habilidad") || campo("habilidades")).split(/ o |,/).map((parte) => parte.trim()).filter(Boolean),
      movimientos: ["mov1", "mov2", "mov3", "mov4"].map((clave) => movimientoDe(campo(clave))).filter(Boolean),
      cinta: limpiar(campo("cinta")) || null,
    }
  })
}

function fechaDe(celda: string): FechaEvento {
  const texto = limpiar(celda).trim()
  switch (normalizar(texto)) {
    case "no realizado":
    case "no disponible":
      return { estado: "no_realizado" }
    case "":
    case "desconocido":
      return { estado: "sin_datos_en_origen" }
    default:
      return { texto }
  }
}

function paginaDe(nombreCrudo: string, descripcionCruda: string): string | null {
  const destinos = [
    ...enlaces(nombreCrudo).map(({ destino }) => destino),
    ...plantillasLlamadas(descripcionCruda, "AP").flatMap(({ posicionales }) => posicionales),
  ]
  return destinos.find((destino) => destino.startsWith("Evento ") && destino !== "Evento Pokémon") ?? null
}

function juegosDeEvento(
  gen: EventoCrudo["gen"],
  nombre: string,
  nombrados: Record<string, string>,
  titulo: string,
  descripcionCruda: string,
  avisos: string[],
): ClaveJuego[] | null {
  const juegos = new Set<ClaveJuego>()
  for (const [parametro, valor] of Object.entries(nombrados)) {
    const clave = parametro.toLowerCase()
    const ediciones = gen === 3 ? JUEGOS_III.get(clave)
      : gen === 5 && clave === "nb" ? ["negro", "blanco"] as const
      : undefined
    if (!ediciones) {
      avisos.push(`${nombre}: ${parametro} = ${valor}`)
    } else if (normalizar(valor) === "si") {
      for (const juego of ediciones) juegos.add(juego)
    }
  }

  if (gen === 3 || juegos.size) return juegos.size ? [...juegos] : null
  if (gen === 4) {
    const ediciones = juegosDeTitulo(limpiar(titulo), JUEGOS_IV)
    if (!ediciones?.length || ediciones.some((juego) => !JUEGOS_IV.includes(juego))) {
      throw new Error(`${nombre}: no se pudieron resolver los juegos de la sección «${titulo}»`)
    }
    return ediciones
  }

  const secuelas = juegosDeTitulo(titulo, JUEGOS_V)?.filter((juego) => juego === "negro2" || juego === "blanco2")
  if (secuelas?.length) return secuelas

  for (const { destino } of enlaces(descripcionCruda)) {
    if (!destino.startsWith("Pokémon ")) continue
    for (const juego of juegosDeTitulo(destino, JUEGOS_V) ?? []) {
      if (JUEGOS_V.includes(juego)) juegos.add(juego)
    }
  }
  if (juegos.size) return [...juegos]
  avisos.push(`${nombre}: sin datos de juegos en origen`)
  return null
}

export function leerLista(wikitexto: string, gen: EventoCrudo["gen"], avisos: string[]): EventoCrudo[] {
  const texto = sinRefs(wikitexto)
  const cabeceras = secciones(texto)
    .filter(({ nivel }) => nivel === 2 || nivel === 3)
    .map(({ nivel, titulo, inicio, cuerpo }) => {
      const inicioCuerpo = texto.indexOf("\n", inicio) + 1
      return { nivel, titulo, inicioCuerpo, fin: inicioCuerpo + cuerpo.length }
    })
  return plantillas(texto).filter(({ nombre }) => nombre.toLowerCase() === "evento").map((plantilla) => {
    const { inicio, nombrados, posicionales } = plantilla
    const [nombreCrudo, , japon, europa, america, ...partesDescripcion] = posicionales
    const contiene = ({ inicioCuerpo, fin }: typeof cabeceras[number]) => inicio >= inicioCuerpo && inicio < fin
    const tituloNivel2 = cabeceras.find((seccion) => seccion.nivel === 2 && contiene(seccion))?.titulo ?? ""
    const tituloNivel3 = cabeceras.find((seccion) => seccion.nivel === 3 && contiene(seccion))?.titulo ?? ""
    const año = /Eventos del (\d{4})/.exec(tituloNivel2)?.[1]
    const nombre = limpiar(nombreCrudo ?? "")
    const descripcionCruda = partesDescripcion.filter(Boolean).join("\n")
    return {
      gen,
      nombre,
      año: año ? Number(año) : null,
      juegos: juegosDeEvento(gen, nombre, nombrados, tituloNivel3, descripcionCruda, avisos),
      fechas: { japon: fechaDe(japon ?? ""), europa: fechaDe(europa ?? ""), america: fechaDe(america ?? "") },
      descripcion: limpiar(descripcionCruda.replace(/^;.*$/gm, "")),
      descripcionCruda,
      fichas: leerFichas(descripcionCruda, nombre),
      paginaDedicada: paginaDe(nombreCrudo ?? "", descripcionCruda),
    }
  })
}
