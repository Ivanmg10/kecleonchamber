import type { ClaveJuego } from "../../../data/juegos"
import type { ArticuloTienda, ObjetoEnLugar, Tienda } from "../../../data/tipos"
import { limpiar, normalizar, slug } from "../comun"
import { marcaDeEdicion, quitarMarca } from "../ediciones"
import { enlaces, plantillasLlamadas, secciones } from "../wikitext"
import type { Plantilla, Seccion } from "../wikitext"
import { CABECERAS_OBJETO, CABECERAS_TIENDA, juegosDeTitulo, nombreYEnlace, precioDe } from "./comun"
import type { ContextoLugar } from "./comun"

type FilaObjeto = Omit<ObjetoEnLugar, "sprite">
type FilaArticulo = Omit<ArticuloTienda, "sprite">
type TiendaLeida = Omit<Tienda, "articulos"> & { articulos: FilaArticulo[] }

export function* seccionesConJuegos(wikitexto: string, ctx: ContextoLugar) {
  const seccionesPagina = secciones(wikitexto)
  const ruta: { seccion: Seccion; juegos: ClaveJuego[] | null }[] = []
  yield { titulo: "", cuerpo: wikitexto.slice(0, seccionesPagina[0]?.inicio), titulos: [], juegos: null }
  for (const [i, seccion] of seccionesPagina.entries()) {
    while ((ruta.at(-1)?.seccion.nivel ?? 0) >= seccion.nivel) ruta.pop()
    const juegos = juegosDeTitulo(seccion.titulo, ctx.juegosDelLugar) ?? ruta.at(-1)?.juegos ?? null
    ruta.push({ seccion, juegos })
    const siguiente = seccionesPagina[i + 1]
    const desde = wikitexto.indexOf("\n", seccion.inicio) + 1
    const cuerpo = siguiente ? wikitexto.slice(desde, siguiente.inicio) : seccion.cuerpo
    yield { titulo: seccion.titulo, cuerpo, titulos: ruta.map(({ seccion }) => seccion.titulo), juegos }
  }
}

const PREFIJO = "TP/Encabezado/"

export function juegosDelBloque(
  juegos: readonly ClaveJuego[] | null,
  ctx: ContextoLugar,
  titulo: string,
  tipo: "objetos" | "tienda" | "entrenadores",
  categoria?: string,
): readonly ClaveJuego[] {
  if (juegos !== null) return juegos
  const detalle = categoria ? ` (${categoria})` : ""
  const asignacion = tipo === "tienda" ? "asignada" : "asignados"
  const destino = ctx.juegosDelLugar.length
    ? `${asignacion} a los juegos del lugar`
    : "se descarta el bloque porque el lugar no tiene juegos"
  ctx.avisos.push(`${ctx.titulo}: ${tipo} sin sección que diga el juego en «${titulo}»${detalle}, ${destino}`)
  return ctx.juegosDelLugar
}

function* bloques(cuerpo: string, cabeceras: readonly string[]) {
  let bloque: { categoria: string; filas: Plantilla[] } | null = null
  for (const plantilla of plantillasLlamadas(cuerpo, (nombre) => (
    nombre.startsWith(PREFIJO) || nombre === "TP/Objeto" || nombre === "TP/Fin"
  ))) {
    if (plantilla.nombre === "TP/Objeto") {
      bloque?.filas.push(plantilla)
      continue
    }

    if (bloque?.filas.length) yield bloque
    bloque = null
    if (!plantilla.nombre.startsWith(PREFIJO)) continue
    const categoria = plantilla.nombre.slice(PREFIJO.length)
    if (!cabeceras.includes(normalizar(categoria))) continue
    bloque = { categoria, filas: [] }
  }
  if (bloque?.filas.length) yield bloque
}

function juegosDeFila(
  { nombrados, posicionales }: Plantilla,
  juegos: readonly ClaveJuego[],
  ctx: ContextoLugar,
  titulo: string,
  descripcion = "",
): readonly ClaveJuego[] {
  const nota = limpiar((nombrados.nota ?? "").replace(/<ref\b[^>]*?\/>|<ref\b[^>]*>([\s\S]*?)<\/ref>/gi, "$1"))
  const parentesis = Array.from(descripcion.matchAll(/\(([^()]*)\)/g), ([, contenido]) => contenido.trim())
  let ediciones = juegos
  for (const restriccion of [nota, ...parentesis]) {
    if (!/^solo en\b/.test(normalizar(restriccion))) continue

    const juegosRestriccion = juegosDeTitulo(restriccion, ctx.juegosDelLugar)
    if (juegosRestriccion === null) continue
    if (juegosRestriccion.length === 0) return juegosRestriccion
    ediciones = ediciones.filter((juego) => juegosRestriccion.includes(juego))
    if (ediciones.length === 0) {
      ctx.avisos.push(`${ctx.titulo}: se descarta «${limpiar(posicionales[0] ?? "")}» en «${titulo}» porque la nota «${restriccion}» no coincide con los juegos del bloque`)
      break
    }
  }
  return ediciones
}

function restringirPorMarca(
  fila: Plantilla, juegosBloque: readonly ClaveJuego[], ctx: ContextoLugar, titulo: string, descripcionCruda?: string,
) {
  let descripcion = limpiar(descripcionCruda ?? "")
  let ediciones = juegosDeFila(fila, juegosBloque, ctx, titulo, descripcion)
  if (!ediciones.length) return { ediciones, descripcion }

  const { nombrados, posicionales } = fila
  for (const [origen, crudo] of [["nota", nombrados.nota], ["descripcion", descripcionCruda]] as const) {
    if (!crudo) continue
    const m = marcaDeEdicion(crudo)
    if (!m) continue
    const coincidentes = ediciones.filter((juego) => m.juegos.includes(juego))
    if (!coincidentes.length) {
      ctx.avisos.push(`${ctx.titulo}: se ignora la marca «${m.marca}» de «${limpiar(posicionales[0] ?? "")}» en «${titulo}» porque no coincide con los juegos del bloque`)
      continue
    }
    ediciones = coincidentes
    if (origen === "descripcion" && juegosBloque.some((juego) => !m.juegos.includes(juego))) {
      descripcion = quitarMarca(descripcion, m.marca)
    }
  }
  return { ediciones, descripcion }
}

function identificarObjeto(crudo: string, extra: string) {
  const { nombre, enlace } = nombreYEnlace(crudo)
  let movimientoMt: string | null = null
  if (/^M[TO]\d+$/.test(nombre) && !/^[x×]\s*\d+$/.test(normalizar(limpiar(extra)))) {
    const movimiento = limpiar(enlaces(extra)[0]?.texto ?? "")
    if (movimiento && normalizar(movimiento) !== "recurrente") movimientoMt = movimiento
  }
  return { nombre, slug: slug(enlace) || null, movimientoMt }
}

function agregar<T>(mapa: Map<ClaveJuego, T[]>, juego: ClaveJuego, fila: T): void {
  const anteriores = mapa.get(juego)
  if (anteriores) anteriores.push(fila)
  else mapa.set(juego, [fila])
}

export function leerObjetos(wikitexto: string, ctx: ContextoLugar): Map<ClaveJuego, FilaObjeto[]> {
  const resultado = new Map<ClaveJuego, FilaObjeto[]>()
  for (const { cuerpo, titulo, juegos } of seccionesConJuegos(wikitexto, ctx)) {
    if (juegos?.length === 0) continue
    for (const { filas } of bloques(cuerpo, CABECERAS_OBJETO)) {
      const juegosBloque = juegosDelBloque(juegos, ctx, titulo, "objetos")
      if (!juegosBloque.length) continue

      for (const fila of filas) {
        const [crudo = "", descripcionCruda = "", extra = ""] = fila.posicionales
        const { ediciones, descripcion } = restringirPorMarca(fila, juegosBloque, ctx, titulo, descripcionCruda)
        if (!ediciones.length) continue
        const extraLimpio = normalizar(limpiar(extra))
        const cantidad = /[x×]\s*(\d+)/.exec(extraLimpio)?.[1]
        const objeto: FilaObjeto = {
          ...identificarObjeto(crudo, extra),
          descripcion,
          oculto: /ocult[oa]/.test(normalizar(descripcion)),
          cantidad: cantidad ? Number(cantidad) : null,
          recurrente: extraLimpio.includes("recurrente"),
        }
        for (const juego of ediciones) agregar(resultado, juego, objeto)
      }
    }
  }
  return resultado
}

export function leerTiendas(wikitexto: string, ctx: ContextoLugar): Map<ClaveJuego, TiendaLeida[]> {
  const resultado = new Map<ClaveJuego, TiendaLeida[]>()
  for (const { cuerpo, titulo, juegos } of seccionesConJuegos(wikitexto, ctx)) {
    if (juegos?.length === 0) continue
    const tiendasEtiqueta = new Map<ClaveJuego, TiendaLeida>()
    const etiquetas = cuerpo.matchAll(/^;([^\r\n]+)/gm)
    let etiqueta = etiquetas.next().value
    let nombreTienda = limpiar(titulo)
    for (const { filas, categoria } of bloques(cuerpo, CABECERAS_TIENDA)) {
      const juegosBloque = juegosDelBloque(juegos, ctx, titulo, "tienda", categoria)
      if (!juegosBloque.length) continue

      for (const fila of filas) {
        while (etiqueta && etiqueta.index < fila.inicio) {
          nombreTienda = limpiar(etiqueta[1])
          tiendasEtiqueta.clear()
          etiqueta = etiquetas.next().value
        }
        const { ediciones } = restringirPorMarca(fila, juegosBloque, ctx, titulo)
        if (!ediciones.length) continue
        const [crudo = "", precioCrudo = "", extra = ""] = fila.posicionales
        const { precio, moneda, texto: precioTexto } = precioDe(precioCrudo)
        const articulo: FilaArticulo = {
          ...identificarObjeto(crudo, extra), precio, moneda, precioTexto, categoria,
        }
        for (const juego of ediciones) {
          let tiendaJuego = tiendasEtiqueta.get(juego)
          if (!tiendaJuego) {
            tiendaJuego = { nombre: nombreTienda, articulos: [] }
            tiendasEtiqueta.set(juego, tiendaJuego)
            agregar(resultado, juego, tiendaJuego)
          }
          tiendaJuego.articulos.push(articulo)
        }
      }
    }
  }
  return resultado
}
