import type { ClaveJuego } from "../../../data/juegos"
import { JUEGOS_PRINCIPALES, enJuego, esMarca } from "../../../data/enJuego"
import type { Movimiento, Pokemon } from "../../../data/tipos"
import { normalizar } from "../comun"
import { FORMAS } from "./formas"
import { idPokemon, numeroRegional, POKEDEX_JUEGO, TIPO_POR_ID, VG_JUEGO } from "./pokeapi"
import type { Fila, PokeApi } from "./pokeapi"

const GENS = [1, 2, 3, 4, 5] as const

export interface CorreccionRegional {
  slug: string
  juego: ClaveJuego
  wikidex: number | null
  pokeapi: number | null
  corregido: boolean
}

/** Id de PokeAPI (pokemon.csv) de una entrada del dataset, o null. */
export function idPokeApi(api: PokeApi, p: Pick<Pokemon, "slug" | "especie" | "nacional">): number | null {
  const def = FORMAS[p.especie]?.find((d) => d.slug === p.slug)
  if (def) return idPokemon(api, def.pokeapi)
  return api.pokemonPorId.has(p.nacional) ? p.nacional : null
}

/**
 * Pokédex regional: un número que falta en WikiDex o repetido en dos especies se corrige con `pokemon_dex_numbers`.
 * Solo toca las especies afectadas (cambia `regional` de la forma base) y devuelve lo que ha hecho.
 */
export function corregirRegional(api: PokeApi, pokemon: Pokemon[]): CorreccionRegional[] {
  const out: CorreccionRegional[] = []
  const bases = pokemon.filter((p) => p.slug === p.especie)
  for (const [clave, pokedex] of Object.entries(POKEDEX_JUEGO) as [ClaveJuego, number][]) {
    const cuenta = new Map<number, number>()
    for (const b of bases) {
      const n = b.regional[clave]
      if (n !== undefined) cuenta.set(n, (cuenta.get(n) ?? 0) + 1)
    }
    for (const b of bases) {
      const hoy = b.regional[clave]
      const falta = hoy === undefined
      const repetido = hoy !== undefined && (cuenta.get(hoy) ?? 0) > 1
      if (!falta && !repetido) continue
      const api_ = numeroRegional(api, b.nacional, pokedex)
      if (falta && api_ === null) continue // WikiDex y PokeAPI coinciden en que no está en esa pokédex
      if (api_ === hoy) continue // de los dos repetidos, el que PokeAPI confirma
      const corregido = api_ !== null
      if (corregido) b.regional[clave] = api_
      out.push({ slug: b.slug, juego: clave, wikidex: hoy ?? null, pokeapi: api_, corregido })
    }
  }
  return out
}

const num = (s: string | undefined): number | null => (s === undefined || s === "" ? null : Number(s))
const lista = (xs: string[]) => (xs.length > 0 ? xs.join(", ") : "—")

function agrupar<T>(filas: Fila[], clave: (f: Fila) => T): Map<T, Fila[]> {
  const m = new Map<T, Fila[]>()
  for (const f of filas) {
    const k = clave(f)
    const a = m.get(k)
    if (a) a.push(f)
    else m.set(k, [f])
  }
  return m
}

const porSlot = (a: Fila, b: Fila) => Number(a.slot) - Number(b.slot)

export function cruzar(api: PokeApi, pokemon: Pokemon[], movimientos: Movimiento[], regional: CorreccionRegional[] = []): string {
  const t = api.tablas
  const tipos: string[] = []
  const stats: string[] = []
  const niveles: string[] = []
  const valores: string[] = []
  const sinPareja: string[] = []

  // ---- Tipos ----
  const tiposHoy = agrupar(t.pokemon_types, (f) => Number(f.pokemon_id))
  const tiposPasados = agrupar(t.pokemon_types_past, (f) => Number(f.pokemon_id))
  const nombreTipos = (filas: Fila[]) => [...filas].sort(porSlot).map((f) => TIPO_POR_ID[Number(f.type_id)] ?? `?${f.type_id}`)
  const tiposApi = (id: number, g: number): string[] | null => {
    const pasados = agrupar(tiposPasados.get(id) ?? [], (f) => Number(f.generation_id))
    const gen = [...pasados.keys()].filter((x) => x >= g).sort((a, b) => a - b)[0]
    const filas = gen !== undefined ? pasados.get(gen)! : tiposHoy.get(id)
    return filas ? nombreTipos(filas) : null
  }

  // ---- Stats ----
  const statsApi = agrupar(t.pokemon_stats, (f) => Number(f.pokemon_id))
  const CAMPOS_STAT = [["ps", 1], ["ataque", 2], ["defensa", 3], ["ataqueEsp", 4], ["defensaEsp", 5], ["velocidad", 6]] as const

  // ---- Movimientos: pareja WikiDex <-> PokeAPI por nombre en español ----
  const idsPorNombre = new Map<string, number>()
  for (const f of t.move_names) if (f.local_language_id === "7" && !idsPorNombre.has(normalizar(f.name))) idsPorNombre.set(normalizar(f.name), Number(f.move_id))
  const idDeMov = new Map<string, number>()
  const slugDeId = new Map<number, string>()
  for (const m of movimientos) {
    const nombres = [m.nombre, m.nombreActual, m.nombreHispano, ...Object.values(m.nombrePorGen), ...m.fuente.titulo.split("/")]
    const id = nombres.flatMap((n) => (typeof n === "string" ? (idsPorNombre.get(normalizar(n)) ?? []) : []))[0]
    if (id === undefined) {
      sinPareja.push(`- ${m.slug}: movimiento sin move_names en PokeAPI (${m.nombre})`)
      continue
    }
    idDeMov.set(m.slug, id)
    if (!slugDeId.has(id)) slugDeId.set(id, m.slug)
  }
  const identificadorMov = new Map(t.moves.map((f) => [Number(f.id), f.identifier]))
  const nombreMov = (id: number) => slugDeId.get(id) ?? `?${identificadorMov.get(id) ?? id}`

  const aprendeApi = new Map<string, Set<string>>()
  const vgsUsados = new Set(Object.values(VG_JUEGO).filter((v): v is number => v !== null))
  for (const f of t.pokemon_moves) {
    if (f.pokemon_move_method_id !== "1" || !vgsUsados.has(Number(f.version_group_id))) continue
    const k = `${f.pokemon_id}:${f.version_group_id}`
    const s = aprendeApi.get(k) ?? new Set<string>()
    s.add(`${Number(f.level)} ${nombreMov(Number(f.move_id))}`)
    aprendeApi.set(k, s)
  }

  for (const p of pokemon) {
    const id = idPokeApi(api, p)
    if (id === null) {
      sinPareja.push(`- ${p.slug}: Pokémon sin id en PokeAPI`)
      continue
    }
    for (const g of GENS) {
      const d = p.porGen[String(g) as "1"]
      if (esMarca(d)) continue
      const pa = tiposApi(id, g)
      if (pa && pa.join("/") !== d.tipos.join("/")) tipos.push(`- ${p.slug} · Gen ${g}: WikiDex ${d.tipos.join("/")} · PokeAPI ${pa.join("/")}`)
    }

    // Gen 5 de WikiDex contra el valor de hoy de PokeAPI: una diferencia puede ser un cambio de Gen VI en adelante.
    const d5 = p.porGen["5"]
    const sa = statsApi.get(id)
    if (!esMarca(d5) && !esMarca(d5.stats) && sa) {
      const wiki: string[] = []
      const otro: string[] = []
      for (const [campo, statId] of CAMPOS_STAT) {
        const v = num(sa.find((f) => f.stat_id === String(statId))?.base_stat)
        if (v !== null && v !== d5.stats[campo]) {
          wiki.push(`${campo} ${d5.stats[campo]}`)
          otro.push(`${campo} ${v}`)
        }
      }
      if (wiki.length > 0) stats.push(`- ${p.slug} · Gen 5: WikiDex ${wiki.join(", ")} · PokeAPI ${otro.join(", ")}`)
    }

    for (const j of JUEGOS_PRINCIPALES) {
      const vg = VG_JUEGO[j]
      const v = enJuego(p.movimientos, j)
      if (vg === null || esMarca(v) || esMarca(v.nivel)) continue
      const wiki = new Set(v.nivel.map(([n, s]) => `${n} ${s}`))
      const otro = aprendeApi.get(`${id}:${vg}`) ?? new Set<string>()
      const soloWiki = [...wiki].filter((x) => !otro.has(x))
      const soloApi = [...otro].filter((x) => !wiki.has(x))
      if (soloWiki.length > 0 || soloApi.length > 0) niveles.push(`- ${p.slug} · ${j}: WikiDex ${lista(soloWiki)} · PokeAPI ${lista(soloApi)}`)
    }
  }

  // ---- Valores de movimientos ----
  const movPorId = new Map(t.moves.map((f) => [Number(f.id), f]))
  const cambios = agrupar(t.move_changelog, (f) => Number(f.move_id))
  const grupo = (f: Fila) => api.versionGroups.get(Number(f.changed_in_version_group_id))
  for (const m of movimientos) {
    const id = idDeMov.get(m.slug)
    const fila = id === undefined ? undefined : movPorId.get(id)
    if (id === undefined || !fila) continue
    for (const g of GENS) {
      const d = m.porGen[String(g) as "1"]
      if (esMarca(d)) continue
      // El grupo de versiones más antiguo posterior a la gen g dice qué valía antes de cambiar.
      const posteriores = (cambios.get(id) ?? [])
        .filter((c) => (grupo(c)?.generacion ?? 0) > g)
        .sort((a, b) => (grupo(a)?.orden ?? 0) - (grupo(b)?.orden ?? 0))
      const valor = (campo: string) => posteriores.find((c) => c[campo] !== "")?.[campo] ?? fila[campo]
      const wiki: string[] = []
      const otro: string[] = []
      const comparar = (nombre: string, w: number | string | null, p: number | string | null) => {
        if (w !== p) {
          wiki.push(`${nombre} ${w ?? "—"}`)
          otro.push(`${nombre} ${p ?? "—"}`)
        }
      }
      comparar("potencia", d.potencia, num(valor("power")))
      comparar("precision", d.precision, num(valor("accuracy")))
      comparar("pp", d.pp, num(valor("pp")))
      comparar("tipo", d.tipo, TIPO_POR_ID[Number(valor("type_id"))] ?? `?${valor("type_id")}`)
      if (wiki.length > 0) valores.push(`- ${m.slug} · Gen ${g}: WikiDex ${wiki.join(", ")} · PokeAPI ${otro.join(", ")}`)
    }
  }

  const seccion = (titulo: string, lineas: string[], nota?: string) => [`## ${titulo}`, "", ...(nota ? [nota, ""] : []), `${lineas.length} diferencias.`, "", ...lineas, ""]
  const corregidas = regional.filter((r) => r.corregido)
  const sinCorregir = regional.filter((r) => !r.corregido)
  const linea = (r: CorreccionRegional) => `- ${r.slug} · ${r.juego}: WikiDex ${r.wikidex ?? "sin número"} · PokeAPI ${r.pokeapi ?? "sin número"}`
  return [
    "# Cruce con PokeAPI",
    "",
    "El dataset no cambia con este cruce: cuando WikiDex y PokeAPI no coinciden, manda WikiDex (salvo lo de la última sección).",
    "",
    ...seccion("Tipos", tipos),
    ...seccion("Stats actuales", stats, "Gen 5 de WikiDex contra el valor de hoy de PokeAPI: una diferencia puede ser un cambio de Gen VI en adelante."),
    ...seccion("Movimientos por nivel", niveles),
    ...seccion("Valores de movimientos", valores),
    ...seccion("Sin pareja", sinPareja),
    "## Pokédex regional: corregido con PokeAPI (errata de WikiDex)",
    "",
    `${corregidas.length} correcciones.`,
    "",
    ...corregidas.map(linea),
    "",
    ...(sinCorregir.length > 0 ? ["### Repetidos sin corregir (PokeAPI no tiene número)", "", ...sinCorregir.map(linea), ""] : []),
  ].join("\n")
}
