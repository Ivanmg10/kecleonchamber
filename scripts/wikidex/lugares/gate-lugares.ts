import { readFileSync, realpathSync, statSync } from "node:fs"
import path from "node:path"
import { JUEGOS_PRINCIPALES, enJuego, esMarca } from "../../../data/enJuego"
import type { ClaveJuego } from "../../../data/juegos"
import type { IgualQue, Lugar, LugarIndice, MovimientoIndice, ObjetoIndice, PokemonIndice, PorJuego } from "../../../data/tipos"
import { registrar } from "../gate"
import { JUEGOS_AURA, juegosDeRegiones } from "./comun"
import { entrenadoresDeAura, oscurosDistintos } from "./entrenadores"

const CAMPOS = ["encuentros", "objetos", "tiendas", "entrenadores", "imagen"] as const

interface Datos {
  indice: LugarIndice[]
  lugares: Lugar[]
  pokemon: Set<string>
  movimientos: Set<string>
}

function cargar(dir: string): Datos {
  function leer<T>(...partes: string[]): T {
    return JSON.parse(readFileSync(path.join(dir, ...partes), "utf8")) as T
  }
  const indice = leer<LugarIndice[]>("lugares.json")
  return {
    indice,
    lugares: indice.map(({ slug }) => leer<Lugar>("lugares", `${slug}.json`)),
    pokemon: new Set(leer<PokemonIndice[]>("pokemon.json").map(({ slug }) => slug)),
    movimientos: new Set(leer<MovimientoIndice[]>("movimientos.json").map(({ slug }) => slug)),
  }
}

function recuentos({ indice, lugares }: Datos): string[] {
  const errores: string[] = []
  if (indice.length !== 592) errores.push(`${indice.length} lugares, esperados 592`)
  for (const filas of [indice, lugares]) {
    const slugs = new Set<string>()
    for (const lugar of filas) {
      if (slugs.has(lugar.slug)) errores.push(`slug repetido: ${lugar.slug}`)
      slugs.add(lugar.slug)
      if (!lugar.regiones.length) errores.push(`${lugar.slug}: regiones vacío`)
    }
  }
  return [...new Set(errores)]
}

function comprobarJuegos({ indice, lugares }: Datos): string[] {
  const errores: string[] = []
  const juegosPorSlug = new Map(indice.map(l => [l.slug, l.juegos]))
  function comprobarCampo(slug: string, campo: string, valores: PorJuego<unknown>, regionales: readonly ClaveJuego[]) {
    const juegos = juegosPorSlug.get(slug) ?? []
    for (const [juego, valor] of Object.entries(valores)) {
      const ubicacion = `${slug}: ${campo}.${juego}`
      const clave = juego as ClaveJuego
      if (clave === "battle-revolution") {
        if (!esMarca(valor)) errores.push(`${ubicacion}: Battle Revolution no tiene datos de lugares`)
      } else if (!JUEGOS_PRINCIPALES.includes(clave) && clave !== "colosseum" && clave !== "xd") {
        errores.push(`${ubicacion}: juego fuera del catálogo de lugares`)
      } else if (!regionales.includes(clave) && (!esMarca(valor) || valor.estado === "sin_estructurar")) {
        errores.push(`${ubicacion}: bloque fuera de las regiones del lugar`)
      }
    }
    const claves = new Set([...JUEGOS_PRINCIPALES, ...regionales, ...Object.keys(valores) as ClaveJuego[]])
    for (const juego of claves) {
      if (juegos.includes(juego)) continue
      const valor = valores[juego]
      if (!esMarca(valor) || valor.estado !== "no_disponible") {
        errores.push(`${slug}: ${campo}.${juego}: fuera de los juegos del índice debe ser no_disponible`)
      }
    }
  }
  for (const lugar of indice) {
    const regionales: readonly ClaveJuego[] = lugar.regiones.includes("aura") ? JUEGOS_AURA : juegosDeRegiones(lugar.regiones)
    for (const juego of lugar.juegos) {
      if (!regionales.includes(juego)) errores.push(`${lugar.slug}: juego no admitido en el índice: ${juego}`)
    }
    comprobarCampo(lugar.slug, "imagen en el índice", lugar.imagen, regionales)
  }
  for (const lugar of lugares) {
    const regionales = lugar.regiones.includes("aura") ? JUEGOS_AURA : juegosDeRegiones(lugar.regiones)
    for (const campo of CAMPOS) {
      comprobarCampo(lugar.slug, campo, lugar[campo], regionales)
    }
    for (const juego of Object.keys(lugar.mapas ?? {})) {
      if (!juegosPorSlug.get(lugar.slug)?.includes(juego as ClaveJuego)) {
        errores.push(`${lugar.slug}: mapas.${juego} fuera de los juegos del índice`)
      }
    }
  }
  return errores
}

function referencias({ lugares, pokemon, movimientos }: Datos): string[] {
  const errores = new Set<string>()
  for (const lugar of lugares) {
    for (const bloque of Object.values(lugar.encuentros)) {
      if (!Array.isArray(bloque)) continue
      for (const encuentro of bloque) {
        if (encuentro.slug !== null && !pokemon.has(encuentro.slug)) {
          errores.add(`${lugar.slug}: Pokémon de encuentro inexistente: ${encuentro.slug}`)
        }
      }
    }
    for (const bloque of Object.values(lugar.entrenadores)) {
      if (!Array.isArray(bloque)) continue
      for (const entrenador of bloque) {
        for (const miembro of entrenador.equipo) {
          if (miembro.slug !== null && !pokemon.has(miembro.slug)) {
            errores.add(`${lugar.slug}: Pokémon de equipo inexistente: ${miembro.slug}`)
          }
          for (const movimiento of miembro.movimientos) {
            if (movimiento.slug !== null && !movimientos.has(movimiento.slug)) {
              errores.add(`${lugar.slug}: movimiento de equipo inexistente: ${movimiento.slug}`)
            }
          }
        }
      }
    }
  }
  return [...errores]
}

function referenciasObjetos({ lugares }: Datos, dir: string): string[] {
  const archivo = path.join(dir, "objetos.json")
  let indice: ObjetoIndice[]
  try {
    indice = JSON.parse(readFileSync(archivo, "utf8")) as ObjetoIndice[]
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return [`Falta ${archivo}, requerido para comprobar las referencias de objetos`]
    throw e
  }
  const slugs = new Set(indice.map(({ slug }) => slug))
  const errores = new Set<string>()
  for (const lugar of lugares) {
    for (const bloque of Object.values(lugar.objetos)) {
      if (!Array.isArray(bloque)) continue
      for (const { slug } of bloque) {
        if (slug !== null && !slugs.has(slug)) errores.add(`${lugar.slug}: objeto de lugar inexistente: ${slug}`)
      }
    }
    for (const bloque of Object.values(lugar.tiendas)) {
      if (!Array.isArray(bloque)) continue
      for (const { articulos } of bloque) {
        for (const { slug } of articulos) {
          if (slug !== null && !slugs.has(slug)) errores.add(`${lugar.slug}: artículo de tienda inexistente: ${slug}`)
        }
      }
    }
  }
  return [...errores]
}

function imagenes({ indice, lugares }: Datos, dirPublic: string): string[] {
  const errores: string[] = []
  const comprobadas = new Map<string, boolean>()
  function existe(ruta: string): boolean {
    const anterior = comprobadas.get(ruta)
    if (anterior !== undefined) return anterior
    let archivo = false
    try {
      const raiz = realpathSync(dirPublic)
      const destino = realpathSync(path.join(raiz, ruta))
      const relativa = path.relative(raiz, destino)
      archivo = relativa !== ".." && !relativa.startsWith(`..${path.sep}`) && !path.isAbsolute(relativa) && statSync(destino).isFile()
    } catch {
      // Una ruta inexistente o ilegible falla el gate.
    }
    comprobadas.set(ruta, archivo)
    return archivo
  }
  for (const lugar of [...indice, ...lugares]) {
    const regionales = juegosDeRegiones(lugar.regiones)
    for (const [juego, ruta] of Object.entries(lugar.imagen)) {
      if (typeof ruta !== "string") continue
      if (!regionales.includes(juego as ClaveJuego)) errores.push(`${lugar.slug}: imagen.${juego} en un juego no_disponible`)
      if (!existe(ruta)) errores.push(`${lugar.slug}: imagen.${juego} no existe bajo ${dirPublic}: ${ruta}`)
    }
  }
  const imagenesIndice = new Map(indice.map(l => [l.slug, l.imagen]))
  for (const lugar of lugares) {
    for (const [juego, { plantas }] of Object.entries(lugar.mapas ?? {})) {
      const clave = juego as ClaveJuego
      const primera = plantas[0]?.ruta
      if (!primera || lugar.imagen[clave] !== primera || imagenesIndice.get(lugar.slug)?.[clave] !== primera) {
        errores.push(`${lugar.slug}: imagen.${juego} debe coincidir con la primera planta en ficha e índice`)
      }
      for (const [i, { ruta }] of plantas.entries()) {
        if (!existe(ruta)) errores.push(`${lugar.slug}: mapas.${juego}.plantas[${i}] no existe bajo ${dirPublic}: ${ruta}`)
      }
    }
    if (lugar.mapa !== null && !existe(lugar.mapa)) errores.push(`${lugar.slug}: mapa no existe bajo ${dirPublic}: ${lugar.mapa}`)
    for (const [zona, ruta] of Object.entries(lugar.imagenesZona ?? {})) {
      if (!existe(ruta)) errores.push(`${lugar.slug}: imagenesZona.${zona} no existe bajo ${dirPublic}: ${ruta}`)
    }
  }
  return [...new Set(errores)]
}

function esIgualQue(valor: unknown): valor is IgualQue {
  return typeof valor === "object" && valor !== null && "igualQue" in valor
}

function igualQue({ indice, lugares }: Datos): string[] {
  const errores: string[] = []
  function comprobar(slug: string, campo: string, valores: PorJuego<unknown>): void {
    for (const [juego, valor] of Object.entries(valores)) {
      if (!esIgualQue(valor)) continue
      const ubicacion = `${slug}: ${campo}.${juego}`
      const destino = valores[valor.igualQue]
      if (valor.igualQue === juego) errores.push(`${ubicacion}: igualQue apunta a sí mismo`)
      else if (esIgualQue(destino)) errores.push(`${ubicacion}: igualQue encadenado hacia ${valor.igualQue}`)
      else if ((!JUEGOS_PRINCIPALES.includes(valor.igualQue) && valor.igualQue !== "colosseum" && valor.igualQue !== "xd")
        || destino === undefined || esMarca(destino)) {
        errores.push(`${ubicacion}: igualQue sin bloque de destino en ${valor.igualQue}`)
      }
      if (campo === "imagen") errores.push(`${ubicacion}: imagen con igualQue`)
    }
  }
  for (const lugar of lugares) {
    for (const campo of CAMPOS) comprobar(lugar.slug, campo, lugar[campo])
  }
  for (const lugar of indice) comprobar(lugar.slug, "imagen", lugar.imagen)
  return [...new Set(errores)]
}

function bloqueEn<T>(campo: PorJuego<T> | undefined, juego: ClaveJuego): T | undefined {
  if (!campo) return undefined
  try {
    const valor = enJuego(campo, juego)
    return esMarca(valor) ? undefined : valor
  } catch {
    // Los destinos inválidos se señalan en la comprobación de igualQue.
    return undefined
  }
}

function casosFijos({ lugares }: Datos): string[] {
  const errores: string[] = []
  const ruta104 = lugares.find((lugar) => lugar.slug === "ruta-104")
  const encuentros = bloqueEn(ruta104?.encuentros, "esmeralda") ?? []
  if (encuentros.length !== 10 || encuentros.filter((e) => e.metodo === "hierba").length !== 5
    || encuentros.filter((e) => e.metodo === "surfeando").length !== 2
    || encuentros.filter((e) => e.metodo === "pescando" && e.cana !== null).length !== 3) {
    errores.push("Ruta 104 en Esmeralda: se esperaban 5 encuentros de hierba, 2 de surf y 3 de caña")
  }
  if (bloqueEn(ruta104?.objetos, "esmeralda")?.length !== 26) errores.push("Ruta 104 en Esmeralda: se esperaban 26 objetos")
  if (ruta104?.imagen.esmeralda !== "/wikidex/lugares/ruta-104.png") errores.push("Ruta 104 en Esmeralda: imagen incorrecta")

  const gimnasio = lugares.find((lugar) => lugar.slug === "gimnasio-de-ciudad-plateada")
  const brock = bloqueEn(gimnasio?.entrenadores, "rojo")?.find((entrenador) =>
    entrenador.clase === "Brock" || entrenador.nombre === "Brock",
  )
  if (!brock?.lider || brock.dinero !== 1386 || brock.equipo.length !== 2
    || !brock.equipo.some((p) => p.slug === "geodude" && p.nivel === 12)
    || !brock.equipo.some((p) => p.slug === "onix" && p.nivel === 14)) {
    errores.push("Brock en Rojo: se esperaba un líder con 1386, Geodude al nivel 12 y Onix al nivel 14")
  }

  const teselia = lugares.find((lugar) => lugar.slug === "ruta-1-teselia")
  for (const juego of ["negro", "blanco", "negro2", "blanco2"] as const) {
    if (teselia?.imagen[juego] !== "/wikidex/lugares/ruta-1-teselia.png") {
      errores.push(`Ruta 1 (Teselia): imagen incorrecta en ${juego}`)
    }
  }
  return errores
}

function comprobarOscuros({ lugares }: Datos): string[] {
  const errores: string[] = []
  for (const [juego, esperados] of [["colosseum", 47], ["xd", 81]] as const) {
    const total = oscurosDistintos(entrenadoresDeAura(lugares, juego))
    if (total !== esperados) errores.push(`${juego}: ${total} Pokémon oscuros distintos, esperados ${esperados}`)
  }
  return errores
}

function comprobarPescaSafari({ lugares }: Datos): string[] {
  const safari = lugares.find(({ slug }) => slug === "zona-safari-johto")
  const errores: string[] = []
  for (const [juego, bloque] of Object.entries(safari?.encuentros ?? {})) {
    if (!Array.isArray(bloque)) continue
    for (const fila of bloque) {
      if (fila.metodo === "pescando" && !Number.isFinite(fila.porcentaje)) {
        errores.push(`Zona Safari (Johto) [${juego}]: ${fila.zona}, ${fila.nombre}, caña ${fila.cana} (${fila.porcentajeTexto}) sin porcentaje`)
      }
    }
  }
  return errores
}

function casosFijosOrre({ lugares }: Datos): string[] {
  const errores: string[] = []
  const pirita = lugares.find(({ slug }) => slug === "pueblo-pirita")
  const cail = bloqueEn(pirita?.entrenadores, "colosseum")?.some(({ clase, dinero, equipo }) =>
    clase === "Granuja Cail" && dinero === 528 && equipo.some((p) => p.slug === "furret" && p.nivel === 33 && p.oscuro
      && p.movimientos[0]?.slug === null && p.movimientos[0].nombre === "Ataque oscuro"))
  if (!cail) errores.push("Pueblo Pirita en Colosseum: falta Granuja Cail con 528 y Furret oscuro al nivel 33 con Ataque oscuro")

  const monte = lugares.find(({ slug }) => slug === "monte-batalla")
  for (const [juego, nombre, precio] of [["colosseum", "MT32", 1500], ["xd", "MT30", 4500]] as const) {
    const articulo = bloqueEn(monte?.tiendas, juego)?.some(({ articulos }) =>
      articulos.some((articulo) => articulo.nombre === nombre && articulo.precio === precio && articulo.moneda === "pv"))
    if (!articulo) errores.push(`Monte Batalla en ${juego}: falta ${nombre} a ${precio} Pokévales`)
  }

  const espacio = lugares.find(({ slug }) => slug === "poke-espacio")
  const xd = bloqueEn(espacio?.encuentros, "xd")?.filter(({ metodo }) => metodo === "poke-espacio") ?? []
  const colosseum = bloqueEn(espacio?.encuentros, "colosseum") ?? []
  if (xd.length !== 9 || colosseum.length !== 0) errores.push("Poké espacio: se esperaban 9 encuentros en XD y ninguno en Colosseum")
  return errores
}

export function registrarLugares(dirData = "data", dirPublic = "public"): void {
  let datos: Datos | undefined
  let fallo: string | undefined
  const con = (comprobar: (datos: Datos) => string[]) => () => {
    if (!datos && fallo === undefined) {
      try {
        datos = cargar(dirData)
      } catch (e) {
        fallo = `no se pueden leer los datos: ${(e as Error).message}`
      }
    }
    return datos ? comprobar(datos) : [fallo!]
  }
  registrar("lugares · recuentos", con(recuentos))
  registrar("lugares · juegos", con(comprobarJuegos))
  registrar("lugares · referencias", con(referencias))
  registrar("lugares · referencias de objetos", con((datos) => referenciasObjetos(datos, dirData)))
  registrar("lugares · imágenes", con((datos) => imagenes(datos, dirPublic)))
  registrar("lugares · igualQue", con(igualQue))
  registrar("lugares · casos fijos", con(casosFijos))
  registrar("lugares · pesca de la Zona Safari de Johto", con(comprobarPescaSafari))
  registrar("orre · oscuros", con(comprobarOscuros))
  registrar("orre · casos fijos", con(casosFijosOrre))
}
