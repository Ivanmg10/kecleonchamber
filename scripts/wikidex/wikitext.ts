export interface Plantilla {
  nombre: string // normalizado
  posicionales: string[]
  nombrados: Record<string, string>
  inicio: number // índice de "{{"
  fin: number // índice justo después de "}}"
}

export function normalizarNombrePlantilla(n: string): string {
  const s = n.trim().replace(/_/g, " ").replace(/\s+/g, " ")
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** Parte `texto` por `|` de primer nivel, fuera de {{…}}, {{{…}}} y [[…]]. */
function partirPrimerNivel(texto: string): string[] {
  const trozos: string[] = []
  const pila: string[] = []
  let desde = 0
  for (let i = 0; i < texto.length; i++) {
    if (texto.startsWith("{{{", i)) {
      pila.push("{{{")
      i += 2
    } else if (texto.startsWith("}}}", i) && pila[pila.length - 1] === "{{{") {
      pila.pop()
      i += 2
    } else if (texto.startsWith("{{", i) || texto.startsWith("[[", i)) {
      pila.push(texto.slice(i, i + 2))
      i += 1
    } else if (texto.startsWith("}}", i) || texto.startsWith("]]", i)) {
      pila.pop()
      i += 1
    } else if (texto[i] === "|" && pila.length === 0) {
      trozos.push(texto.slice(desde, i))
      desde = i + 1
    }
  }
  trozos.push(texto.slice(desde))
  return trozos
}

export function rangosPlantillas(texto: string): [inicio: number, fin: number][] {
  const rangos: [number, number][] = []
  const pila: { tipo: 2 | 3; pos: number }[] = []
  for (let i = 0; i < texto.length; i++) {
    if (texto.startsWith("{{{", i)) {
      pila.push({ tipo: 3, pos: i })
      i += 2
    } else if (texto.startsWith("{{", i)) {
      pila.push({ tipo: 2, pos: i })
      i += 1
    } else if (texto.startsWith("}}", i)) {
      const tope = pila[pila.length - 1]
      if (tope?.tipo === 3 && texto.startsWith("}}}", i)) {
        pila.pop()
        i += 2
      } else if (tope?.tipo === 2) {
        pila.pop()
        rangos.push([tope.pos, i + 2])
        i += 1
      }
    }
  }
  return rangos.sort((a, b) => a[0] - b[0])
}

export function plantillas(texto: string): Plantilla[] {
  const out: Plantilla[] = []
  for (const [inicio, fin] of rangosPlantillas(texto)) {
    const [primero, ...resto] = partirPrimerNivel(texto.slice(inicio + 2, fin - 2))
    const nombre = normalizarNombrePlantilla(primero.split("\n")[0])
    if (!nombre || nombre.startsWith("#")) continue
    const posicionales: string[] = []
    const nombrados: Record<string, string> = {}
    for (const trozo of resto) {
      const eq = trozo.indexOf("=")
      const llaves = trozo.indexOf("{{")
      const corchetes = trozo.indexOf("[[")
      const nombrado =
        eq >= 0 &&
        (llaves < 0 || eq < llaves) &&
        (corchetes < 0 || eq < corchetes) &&
        !trozo.slice(0, eq).includes("<")
      if (nombrado) nombrados[trozo.slice(0, eq).trim()] = trozo.slice(eq + 1).trim()
      else posicionales.push(trozo.trim())
    }
    out.push({ nombre, posicionales, nombrados, inicio, fin })
  }
  return out
}

export function plantillasLlamadas(texto: string, nombre: string | ((n: string) => boolean)): Plantilla[] {
  const ok = typeof nombre === "string" ? ((n: string) => n === normalizarNombrePlantilla(nombre)) : nombre
  return plantillas(texto).filter((p) => ok(p.nombre))
}

export interface Seccion { nivel: number; titulo: string; cuerpo: string; inicio: number }

export function secciones(texto: string): Seccion[] {
  const cabeceras: { nivel: number; titulo: string; inicio: number; finLinea: number }[] = []
  let pos = 0
  for (const linea of texto.split("\n")) {
    const m = /^(=+)\s*(.*?)\s*\1\s*$/.exec(linea)
    if (m) cabeceras.push({ nivel: m[1].length, titulo: m[2], inicio: pos, finLinea: pos + linea.length + 1 })
    pos += linea.length + 1
  }
  return cabeceras.map((c, i) => {
    const sig = cabeceras.slice(i + 1).find((h) => h.nivel <= c.nivel)
    return { nivel: c.nivel, titulo: c.titulo, cuerpo: texto.slice(c.finLinea, sig ? sig.inicio : texto.length), inicio: c.inicio }
  })
}

export interface Enlace { destino: string; texto: string }

const ES_ARCHIVO = /^(archivo|imagen|file|categoría|category):/i

export function enlaces(texto: string): Enlace[] {
  const out: Enlace[] = []
  for (const m of texto.matchAll(/\[\[([^[\]]*)\]\]/g)) {
    const barra = m[1].indexOf("|")
    const crudo = barra >= 0 ? m[1].slice(0, barra) : m[1]
    const destino = crudo.split("#")[0].trim()
    if (ES_ARCHIVO.test(destino)) continue
    out.push({ destino, texto: barra >= 0 ? m[1].slice(barra + 1) : m[1] })
  }
  return out
}

function sinArchivos(texto: string): string {
  const pila: number[] = []
  let cursor = 0
  let out = ""
  for (const { 0: marca, index } of texto.matchAll(/\[\[|\]\]/g)) {
    if (marca === "[[") pila.push(index)
    else {
      const inicio = pila.pop()
      if (inicio === undefined || pila.length || !ES_ARCHIVO.test(texto.slice(inicio + 2, index).trimStart())) continue
      out += texto.slice(cursor, inicio)
      cursor = index + 2
    }
  }
  return out + texto.slice(cursor)
}

const ENTIDADES = new Map(Object.entries({
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", bull: "•", rarr: "→", larr: "←",
  ndash: "–", mdash: "—", hellip: "…", middot: "·", times: "×", iexcl: "¡", iquest: "¿",
  aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú", ntilde: "ñ", uuml: "ü",
  Aacute: "Á", Eacute: "É", Iacute: "Í", Oacute: "Ó", Uacute: "Ú", Ntilde: "Ñ", Uuml: "Ü",
}))

function decodificarEntidades(texto: string): string {
  return texto.replace(/&(#(?:x[\da-f]+|\d+)|[a-z][a-z\d]*);/gi, (original, codigo: string) => {
    if (!codigo.startsWith("#")) return ENTIDADES.get(codigo) ?? original
    const n = /^#x/i.test(codigo) ? Number.parseInt(codigo.slice(2), 16) : Number(codigo.slice(1))
    return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : "�"
  })
}

export function textoLimpio(texto: string): string {
  return decodificarEntidades(sinArchivos(texto
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<gallery(?:\s[^>]*)?>[\s\S]*?<\/gallery\s*>/gi, "")
    .replace(/<ref\b[^>]*\/>/gi, "")
    .replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/gi, ""))
    .replace(/\[\[([^[\]]*)\]\]/g, (_, c: string) => {
      const barra = c.indexOf("|")
      const destino = (barra >= 0 ? c.slice(0, barra) : c).trim()
      return ES_ARCHIVO.test(destino) ? "" : barra >= 0 ? c.slice(barra + 1) : c
    })
    .replace(/\[(?:https?:\/\/|\/\/)[^\s\]]+(?:\s+([^\]]*))?\]/gi, (_, etiqueta?: string) => etiqueta ?? "")
    .replace(/'{2,3}/g, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?[a-zA-Z][^>]*>/g, ""))
    .replace(/\(\s*\)/g, "")
    .replace(/[^\S\n]+(?=,|\.(?!\.\.))/g, "")
    .replace(/([,:]),+/g, "$1")
    .replace(/[^\S\n]+/g, " ")
    .trim()
}
