import { normalizar } from "../comun"

export function claveAlias(s: string): string {
  return normalizar(s).replace(/[ .\-'’]/g, "")
}

function titulosDe(titulo: string): string[] {
  return titulo.includes("/") ? [titulo, ...titulo.split("/")] : [titulo]
}

export function nombresAResolver(nombresLugares: Iterable<string>, titulosObjeto: string[]): string[] {
  const titulos = new Set(titulosObjeto.flatMap(titulosDe).map(normalizar))
  return [...new Set(nombresLugares)].filter((nombre) => !titulos.has(normalizar(nombre)))
}

export function construirAlias(
  objetos: { slug: string; titulo: string; nombre: string; nombreHispano: string | null; mt: string | null; extra: string[] }[],
  redirecciones: Map<string, string>,
): { mapa: Map<string, string>; ambiguas: string[] } {
  const mapa = new Map<string, string>()
  const ambiguas = new Set<string>()
  const porTitulo = new Map<string, string>()
  for (const objeto of objetos) {
    const { titulo, nombre, nombreHispano, slug, mt, extra } = objeto
    porTitulo.set(titulo, slug)
    const directas = [...titulosDe(titulo), titulo.replace(/ \(objeto\)$/, ""), nombre, nombreHispano, slug, ...extra]
    if (mt) directas.push(mt, mt.slice(0, 2) + mt.slice(2).padStart(3, "0"))
    for (const alias of directas) {
      const clave = claveAlias(alias ?? "")
      if (!clave || ambiguas.has(clave)) continue
      const anterior = mapa.get(clave)
      if (anterior !== undefined && anterior !== slug) {
        mapa.delete(clave)
        ambiguas.add(clave)
      } else {
        mapa.set(clave, slug)
      }
    }
  }
  for (const [pedido, titulo] of redirecciones) {
    const destino = porTitulo.get(titulo)
    const clave = claveAlias(pedido)
    if (destino !== undefined && clave && !mapa.has(clave) && !ambiguas.has(clave)) mapa.set(clave, destino)
  }
  return { mapa, ambiguas: [...ambiguas] }
}

export function resolverObjeto(mapa: Map<string, string>, entrada: { nombre: string; slug: string | null }): string | null {
  return mapa.get(claveAlias(entrada.nombre)) ?? mapa.get(claveAlias(entrada.slug ?? "")) ?? null
}
