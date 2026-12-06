export function limpiarTexto(texto: string): string[] {
  return texto
    .split(/\r\n?|\n/)
    .map((linea) => linea.replace(/^[\s*#:]+/, "").trimEnd())
    .filter(Boolean)
}

export const urlWikidex = (titulo: string): string =>
  `https://www.wikidex.net/wiki/${encodeURIComponent(titulo.replaceAll(" ", "_"))}`
