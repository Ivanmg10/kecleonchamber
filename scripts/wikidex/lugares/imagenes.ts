import { createHash } from "node:crypto"
import path from "node:path"
import type { Cliente } from "../client"
import { slug } from "../comun"

export function rutaPublica(archivo: string): string {
  const extension = path.extname(archivo)
  const nombre = archivo.slice(0, archivo.length - extension.length)
  return `/wikidex/lugares/${slug(nombre)}${extension.toLowerCase()}`
}

// «Ciudad porcelana.png» (mapa) y «Ciudad Porcelana.png» (ilustración) darían la misma ruta: las dos llevan sufijo.
export function rutasPublicas(archivos: readonly string[]): Map<string, string> {
  const porRuta = new Map<string, string[]>()
  for (const archivo of new Set(archivos)) {
    const ruta = rutaPublica(archivo)
    porRuta.set(ruta, [...porRuta.get(ruta) ?? [], archivo])
  }
  const rutas = new Map<string, string>()
  for (const [ruta, grupo] of porRuta) {
    for (const archivo of grupo) {
      const sufijo = createHash("sha1").update(archivo).digest("hex").slice(0, 6)
      rutas.set(archivo, grupo.length > 1 ? ruta.replace(/(\.[^./]*)?$/, `-${sufijo}$1`) : ruta)
    }
  }
  return rutas
}

export async function descargarImagenes(
  cliente: Cliente,
  archivos: readonly string[],
  op?: { dirPublic?: string },
): Promise<{ rutas: Map<string, string>; fallos: string[] }> {
  const unicos = [...new Set(archivos)]
  const publicas = rutasPublicas(unicos)
  const urls = await cliente.urlsImagenes(unicos)
  const rutas = new Map<string, string>()
  const fallos: string[] = []
  for (const archivo of unicos) {
    const url = urls.get(archivo)
    if (!url) {
      fallos.push(archivo)
      continue
    }

    const ruta = publicas.get(archivo)!
    try {
      await cliente.descargarImagen(url, path.join(op?.dirPublic ?? "public", ruta))
      rutas.set(archivo, ruta)
    } catch {
      fallos.push(archivo)
    }
  }
  return { rutas, fallos }
}
