import { enJuego } from "../../../data/enJuego"
import { JUEGOS } from "../../../data/juegos"
import type { ClaveJuego } from "../../../data/juegos"
import type { Lugar, ObjetoEnLugarRef, ObjetoEnTiendaRef } from "../../../data/tipos"

type Cruce<T> = Map<string, Map<ClaveJuego, T[]>>

function agregar<T>(cruce: Cruce<T>, slug: string, juego: ClaveJuego, fila: T): void {
  let porJuego = cruce.get(slug)
  if (!porJuego) cruce.set(slug, porJuego = new Map())
  const filas = porJuego.get(juego)
  if (filas) filas.push(fila)
  else porJuego.set(juego, [fila])
}

export function cruzarLugares(
  lugares: Lugar[], resolver: (e: { nombre: string; slug: string | null }) => string | null,
): { enLugares: Cruce<ObjetoEnLugarRef>; tiendas: Cruce<ObjetoEnTiendaRef>; sinResolver: Map<string, number> } {
  const enLugares: Cruce<ObjetoEnLugarRef> = new Map()
  const tiendas: Cruce<ObjetoEnTiendaRef> = new Map()
  const sinResolver = new Map<string, number>()
  const resolverFila = (fila: Parameters<typeof resolver>[0]) => {
    const slug = resolver(fila)
    if (slug === null) sinResolver.set(fila.nombre, (sinResolver.get(fila.nombre) ?? 0) + 1)
    return slug
  }

  for (const lugar of lugares) {
    for (const { clave: juego } of JUEGOS) {
      const objetos = enJuego(lugar.objetos, juego)
      if (Array.isArray(objetos)) {
        for (const fila of objetos) {
          const slug = resolverFila(fila)
          if (slug === null) continue
          const { oculto, cantidad, recurrente, descripcion } = fila
          agregar(enLugares, slug, juego, { lugar: lugar.slug, oculto, cantidad, recurrente, descripcion })
        }
      }
      const bloqueTiendas = enJuego(lugar.tiendas, juego)
      if (Array.isArray(bloqueTiendas)) {
        for (const { nombre: tienda, articulos } of bloqueTiendas) {
          for (const fila of articulos) {
            const slug = resolverFila(fila)
            if (slug === null) continue
            const { precio, moneda, precioTexto } = fila
            agregar(tiendas, slug, juego, { lugar: lugar.slug, tienda, precio, moneda, precioTexto })
          }
        }
      }
    }
  }
  return { enLugares, tiendas, sinResolver }
}
