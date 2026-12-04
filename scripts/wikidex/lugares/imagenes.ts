import path from "node:path"
import type { Cliente } from "../client"
import { slug } from "../comun"

export function rutaPublica(archivo: string): string {
  const extension = path.extname(archivo)
  const nombre = archivo.slice(0, archivo.length - extension.length)
  return `/wikidex/lugares/${slug(nombre)}${extension.toLowerCase()}`
}

export async function descargarImagenes(
  cliente: Cliente,
  archivos: readonly string[],
  op?: { dirPublic?: string },
): Promise<{ rutas: Map<string, string>; fallos: string[] }> {
  const unicos = [...new Set(archivos)]
  const urls = await cliente.urlsImagenes(unicos)
  const rutas = new Map<string, string>()
  const fallos: string[] = []
  for (const archivo of unicos) {
    const url = urls.get(archivo)
    if (!url) {
      fallos.push(archivo)
      continue
    }

    const ruta = rutaPublica(archivo)
    try {
      await cliente.descargarImagen(url, path.join(op?.dirPublic ?? "public", ruta))
      rutas.set(archivo, ruta)
    } catch {
      fallos.push(archivo)
    }
  }
  return { rutas, fallos }
}
