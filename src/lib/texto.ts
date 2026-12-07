export function normalizar(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
}

export function compactar(s: string): string {
  return normalizar(s).replace(/[^a-z0-9♂♀]/g, "")
}

export function consultaValida(q: string): boolean {
  const consulta = q.trim()
  return consulta.length >= 2 || /^\d/.test(consulta)
}

export function limpiarTexto(texto: string): string[] {
  return texto
    .split(/\r\n?|\n/)
    .map((linea) => linea.replace(/^[\s*#:]+/, "").trimEnd())
    .filter(Boolean)
}

export const urlWikidex = (titulo: string): string =>
  `https://www.wikidex.net/wiki/${encodeURIComponent(titulo.replaceAll(" ", "_"))}`
