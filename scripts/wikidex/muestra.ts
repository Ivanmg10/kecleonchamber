export interface FilaMuestra {
  titulo: string
  datos: unknown
}

function mulberry32(semilla: number): () => number {
  let a = semilla >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function escapar(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function elegir(filas: FilaMuestra[], n: number, semilla: number): FilaMuestra[] {
  if (filas.length <= n) {
    return filas
  }
  const azar = mulberry32(semilla)
  const indices = filas.map((_, i) => i)
  // Fisher-Yates parcial: los n primeros quedan elegidos sin repetir.
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(azar() * (indices.length - i))
    const tmp = indices[i]
    indices[i] = indices[j]
    indices[j] = tmp
  }
  return indices.slice(0, n).map((i) => filas[i])
}

export function renderMuestra(
  entidad: string,
  filas: FilaMuestra[],
  op: { n?: number; semilla?: number } = {},
): string {
  const elegidas = elegir(filas, op.n ?? 20, op.semilla ?? 1)
  const e = escapar(entidad)
  const trs = elegidas.map((f) => {
    const url = `https://www.wikidex.net/wiki/${encodeURIComponent(f.titulo.replace(/ /g, "_"))}`
    const json = JSON.stringify(f.datos, null, 2) ?? "undefined"
    return [
      "<tr>",
      `<td><a href="${escapar(url)}" target="_blank" rel="noopener">${escapar(f.titulo)}</a></td>`,
      `<td><pre>${escapar(json)}</pre></td>`,
      "</tr>",
    ].join("")
  })
  return [
    "<!doctype html>",
    '<html lang="es">',
    "<head>",
    '<meta charset="utf-8">',
    `<title>Muestra · ${e}</title>`,
    "<style>",
    "table { width: 100%; border-collapse: collapse; }",
    "th, td { border: 1px solid #888; padding: 4px 8px; vertical-align: top; text-align: left; }",
    "pre { white-space: pre-wrap; font-family: monospace; margin: 0; }",
    "</style>",
    "</head>",
    "<body>",
    `<h1>Muestra de ${e} (${elegidas.length} de ${filas.length})</h1>`,
    "<table>",
    "<tr><th>Página</th><th>Datos</th></tr>",
    ...trs,
    "</table>",
    "</body>",
    "</html>",
    "",
  ].join("\n")
}
