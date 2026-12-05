import type { Pokemon } from "../../../data/tipos"
import { limpiar, normalizar, tablas } from "../comun"
import { enlaces, secciones } from "../wikitext"

export function leerEspeciales(wikitexto: string, resolverMovimiento: (nombre: string) => string | null): Pokemon["especiales"] {
  const seccion = secciones(wikitexto).find((s) => normalizar(s.titulo) === "movimientos especiales")
  if (!seccion) return []

  const especiales: Pokemon["especiales"] = []
  for (const tabla of tablas(seccion.cuerpo, "movespecial")) {
    for (const [aprendizaje, movimiento] of tabla.filas) {
      if (!aprendizaje || !movimiento) continue
      const destinos = enlaces(aprendizaje.contenido).map(({ destino }) => normalizar(destino))
      const juego = destinos.some((d) => d.startsWith("pokemon colosseum")) ? "colosseum"
        : destinos.some((d) => d.startsWith("pokemon xd")) ? "xd" : null
      if (!juego) continue
      const nombre = enlaces(movimiento.contenido)[0]?.texto
      if (!nombre) continue
      especiales.push({ juego, movimiento: resolverMovimiento(nombre), nombre, texto: limpiar(aprendizaje.contenido) })
    }
  }
  return especiales
}
