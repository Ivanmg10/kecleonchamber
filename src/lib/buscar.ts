// Solo servidor: usa los índices y las fichas locales de datos.ts.
import { enJuego, esMarca, genDe } from "@data/enJuego"
import type { Gen, MovimientoIndice, PokemonIndice, Tipo, Via } from "@data/tipos"
import {
  eventoPorId, eventos, fichaPokemon, indiceLugares, indiceMovimientos, indiceObjetos,
  indicePokemon, indicePorSlug, lugaresPorSlug, objetosPorSlug, slugDeLugar, tablaMt,
} from "./datos"
import { existeEn, REGIONES, repartidoEn } from "./eventos"
import { MAX_NACIONAL, nombreJuego, type ClaveJuego } from "./juegos"
import { lugarDeObtencion } from "./lugar"
import { CLASES, METODOS, REGIONES_LUGAR, TIPOS, TIPOS_LUGAR } from "./nombres"
import { codigoEnJuego, imagenObjeto } from "./objeto"
import { catalogoOscuros, esJuegoOscuros, nombreEntrenador } from "./oscuros"
import { spriteGenerico, spriteJuego } from "./sprites"
import { compactar, consultaValida, limpiarTexto, normalizar } from "./texto"

export type TipoResultado = "pokemon" | "lugar" | "objeto" | "mt" | "movimiento" | "evento" | "oscuro"

export type Resultado = {
  tipo: TipoResultado
  nombre: string
  href: string
  resumen: string[]
  mas?: number
  numero?: number
  tipos?: Tipo[]
  imagen?: string
  respaldo?: string
}

export type Entrada = {
  tipo: TipoResultado
  nombre: string
  href: string
  numero?: number
  slug: string
  claves: string[]
  compactas: string[]
}

export const MAX_DESPLEGABLE = 8
export const MAX_CONSULTA = 60

const SECCIONES: Record<TipoResultado, string> = {
  pokemon: "pokemon", lugar: "lugares", objeto: "objetos", mt: "mt",
  movimiento: "movimientos", evento: "eventos", oscuro: "oscuros",
}
const ORDEN_TIPO: Record<TipoResultado, number> = {
  pokemon: 0, lugar: 1, objeto: 2, mt: 2, movimiento: 3, evento: 4, oscuro: 5,
}
const ORDEN_REGIONES_EVENTO = ["japon", "europa", "america"] as const
const SIN_DATOS = "Sin datos en origen"
const indices = new Map<ClaveJuego, Entrada[]>()

function nombreMovimiento(movimiento: MovimientoIndice, gen: Gen): string {
  const nombre = movimiento.nombrePorGen[gen]
  return typeof nombre === "string" ? nombre : movimiento.nombre
}

function indiceDe(k: ClaveJuego): Entrada[] {
  const guardado = indices.get(k)
  if (guardado) return guardado

  const entradas: Entrada[] = []
  function anadir(
    tipo: TipoResultado, slug: string, nombre: string, alias: (string | null)[] = [], numero?: number,
  ) {
    const nombres = [...new Set([nombre, ...alias.filter((clave) => clave !== null)])]
    entradas.push({
      tipo, slug, nombre, href: `/${k}/${SECCIONES[tipo]}/${slug}`,
      ...(numero === undefined ? {} : { numero }),
      claves: nombres.map(normalizar), compactas: nombres.map(compactar),
    })
  }

  const gen = genDe(k)
  const oscuros = esJuegoOscuros(k) ? catalogoOscuros(k) : []
  const numerosOscuros = new Set(oscuros.map(({ nacional }) => nacional))
  for (const { slug, especie, nombre, nacional } of indicePokemon()) {
    if (slug === especie && nacional <= MAX_NACIONAL[gen] && !numerosOscuros.has(nacional)) {
      anadir("pokemon", slug, nombre, [], nacional)
    }
  }
  for (const lugar of indiceLugares()) {
    if (lugar.juegos.includes(k)) anadir("lugar", lugar.slug, lugar.nombre, [lugar.titulo, lugar.nombreHispano])
  }
  const tabla = tablaMt()
  for (const { juegos, mt, slug, nombre } of indiceObjetos()) {
    if (!juegos.includes(k)) continue
    const tipo = mt !== null && codigoEnJuego(slug, k, tabla) !== null ? "mt" : "objeto"
    anadir(tipo, slug, nombre)
  }
  for (const movimiento of indiceMovimientos().values()) {
    if (!esMarca(movimiento.porGen[gen])) {
      anadir("movimiento", movimiento.slug, nombreMovimiento(movimiento, gen), [movimiento.nombre])
    }
  }
  for (const evento of eventos()) {
    if (existeEn(evento, k)) anadir("evento", evento.id, evento.nombre)
  }
  for (const { slug, nombre, nacional } of oscuros) anadir("oscuro", slug, nombre, [], nacional)

  indices.set(k, entradas)
  return entradas
}

function prepararConsulta(q: string) {
  return {
    normal: normalizar(q),
    compacta: compactar(q),
    numero: /^#?0*\d+$/.test(q) ? Number(q.replace(/^#/, "")) : null,
  }
}

function nivelClave(clave: string, consulta: string, porPalabra: boolean): number {
  if (!consulta) return Infinity
  if (clave === consulta) return 0
  if (clave.startsWith(consulta)) return 1
  if (!clave.includes(consulta)) return Infinity
  if (porPalabra && clave.split(/[^a-z0-9]+/).some((palabra) => palabra.startsWith(consulta))) return 2
  return 3
}

function nivelEntrada(e: Entrada, consulta: ReturnType<typeof prepararConsulta>): number | null {
  if (e.numero === consulta.numero) return 0
  let mejor = Infinity
  for (const [i, clave] of e.claves.entries()) {
    let nivel = nivelClave(clave, consulta.normal, true)
    if (nivel === Infinity) nivel = nivelClave(e.compactas[i], consulta.compacta, false)
    if (nivel === 0) return 0
    mejor = Math.min(mejor, nivel)
  }
  return mejor === Infinity ? null : mejor
}

export function nivelCoincidencia(e: Entrada, q: string): number | null {
  return nivelEntrada(e, prepararConsulta(q.trim()))
}

export function compararEntradas(a: Entrada, b: Entrada): number {
  return ORDEN_TIPO[a.tipo] - ORDEN_TIPO[b.tipo] || a.nombre.localeCompare(b.nombre, "es")
}

export function buscar(k: ClaveJuego, q: string): Entrada[] {
  const texto = q.slice(0, MAX_CONSULTA).trim()
  if (!consultaValida(texto)) return []
  const consulta = prepararConsulta(texto)
  const coincidencias = indiceDe(k).flatMap((entrada) => {
    const nivel = nivelEntrada(entrada, consulta)
    return nivel === null ? [] : [{ entrada, nivel }]
  })
  coincidencias.sort((a, b) => a.nivel - b.nivel || compararEntradas(a.entrada, b.entrada))
  return coincidencias.map(({ entrada }) => entrada)
}

export function textoVia(via: Via, k: ClaveJuego): string {
  const partes = [METODOS[via.metodo]]
  if (via.lugares.length) {
    const lugares = lugaresPorSlug()
    partes.push(via.lugares.map((nombre) => lugarDeObtencion(nombre, k, slugDeLugar, lugares).nombre).join(", "))
  }
  if (via.nivel) partes.push(`nv. ${via.nivel}`)
  if (!via.lugares.length && !via.nivel) {
    const detalle = via.condicion || via.texto.replace(/^[^:]{1,30}:\s*/, "").replace(/\.$/, "")
    if (detalle) partes.push(detalle)
  }
  return partes.join(" · ")
}

function primeraLinea(texto: string): string {
  const [linea = SIN_DATOS] = limpiarTexto(texto)
  return linea.length > 80 ? `${linea.slice(0, 79)}…` : linea
}

function resumenPokemon(k: ClaveJuego, slug: string, maxVias?: number): Pick<Resultado, "resumen" | "mas"> {
  const ficha = fichaPokemon(slug)
  const obtencion = ficha?.obtencion && enJuego(ficha.obtencion, k)
  if (!obtencion || (esMarca(obtencion) && obtencion.estado === "sin_datos_en_origen")) {
    return { resumen: [SIN_DATOS] }
  }
  if (esMarca(obtencion) && obtencion.estado === "no_disponible") {
    return { resumen: [`No está en ${nombreJuego(k)}`] }
  }
  if (esMarca(obtencion) || !obtencion.vias.length) return { resumen: [primeraLinea(obtencion.texto)] }

  const resumen = obtencion.vias.slice(0, maxVias).map((via) => textoVia(via, k))
  const mas = obtencion.vias.length - resumen.length
  return mas > 0 ? { resumen, mas } : { resumen }
}

function datosPokemon(pokemon: PokemonIndice | undefined, k: ClaveJuego, gen: Gen) {
  if (!pokemon) return {}
  const datos = pokemon.porGen[gen]
  return {
    imagen: spriteJuego(pokemon.sprite, k),
    respaldo: spriteGenerico(pokemon.sprite),
    ...(esMarca(datos) ? {} : { tipos: datos.tipos }),
  }
}

export function aResultado(k: ClaveJuego, e: Entrada, maxVias?: number): Resultado {
  const { tipo, nombre, href, numero, slug } = e
  const resultado: Resultado = { tipo, nombre, href, resumen: [nombre] }
  if (numero !== undefined) resultado.numero = numero
  const gen = genDe(k)

  switch (tipo) {
    case "pokemon":
      return { ...resultado, ...datosPokemon(indicePorSlug().get(slug), k, gen), ...resumenPokemon(k, slug, maxVias) }
    case "lugar": {
      const lugar = lugaresPorSlug().get(slug)
      if (lugar) resultado.resumen = [[TIPOS_LUGAR[lugar.tipo].singular, ...lugar.regiones.map((r) => REGIONES_LUGAR[r])].join(" · ")]
      break
    }
    case "objeto": {
      const objeto = objetosPorSlug().get(slug)
      resultado.resumen = [objeto?.categoria ?? "Objeto"]
      const img = imagenObjeto(objeto, k)
      if (img) {
        resultado.imagen = img.src
        resultado.respaldo = img.respaldo
      }
      break
    }
    case "mt": {
      const maquina = codigoEnJuego(slug, k, tablaMt())
      const movimiento = maquina && indiceMovimientos().get(maquina.movimiento)
      if (maquina && movimiento) resultado.resumen = [`${maquina.codigo} · ${nombreMovimiento(movimiento, gen)}`]
      break
    }
    case "movimiento": {
      const datos = indiceMovimientos().get(slug)?.porGen[gen]
      if (datos && !esMarca(datos)) {
        const partes = [TIPOS[datos.tipo].nombre, CLASES[datos.clase]]
        if (datos.potencia !== null) partes.push(String(datos.potencia))
        resultado.resumen = [partes.join(" · ")]
      }
      break
    }
    case "evento": {
      const evento = eventoPorId(slug)
      if (evento) {
        const regiones = ORDEN_REGIONES_EVENTO.filter((clave) => repartidoEn(evento, clave))
          .map((clave) => REGIONES.find((region) => region.clave === clave)?.nombre)
        resultado.resumen = [[evento.año, ...regiones].filter((parte) => parte != null).join(" · ")]
      }
      break
    }
    case "oscuro": {
      const aparicion = esJuegoOscuros(k) && catalogoOscuros(k).find((oscuro) => oscuro.slug === slug)?.apariciones[0]
      if (aparicion) {
        const { entrenador, lugarNombre, nivel } = aparicion
        const partes = [lugarNombre]
        if (entrenador) partes.unshift(nombreEntrenador(entrenador))
        if (nivel !== null) partes.push(`nv. ${nivel}`)
        resultado.resumen = [partes.join(" · ")]
      }
      return { ...resultado, ...datosPokemon(indicePorSlug().get(slug), k, 3) }
    }
  }
  return resultado
}

export function buscarApi(k: ClaveJuego, q: string): { total: number; resultados: Resultado[] } {
  const entradas = buscar(k, q)
  return { total: entradas.length, resultados: entradas.slice(0, MAX_DESPLEGABLE).map((e) => aResultado(k, e, 2)) }
}
