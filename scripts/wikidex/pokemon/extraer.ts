import { mkdir, readdir, rm } from "node:fs/promises"
import path from "node:path"
import { JUEGOS } from "../../../data/juegos"
import type { ClaveJuego } from "../../../data/juegos"
import { JUEGOS_PRINCIPALES, enJuego, esMarca, genDe } from "../../../data/enJuego"
import type {
  Aprenden, Aprendizaje, ClaveGen, Gen, Marca, Movimiento, MovimientoIndice, MtJson, Pokemon, PokemonIndice, PorJuego,
} from "../../../data/tipos"
import { crearCliente, normalizarTitulo, titulosFinales } from "../client"
import type { Cliente, PaginaCache } from "../client"
import { escribirAtomico, json, normalizar } from "../comun"
import { ejecutarLlm } from "../llm"
import type { OpcionesLlm } from "../llm"
import { leerListas } from "../listas"
import type { Entidad } from "../listas"
import { mapaLugares } from "../lugares/comun"
import { renderMuestra } from "../muestra"
import { subpaginas, parsearAprendizaje } from "./aprendizaje"
import { corregirRegional, cruzar } from "./conflictos"
import type { CorreccionRegional } from "./conflictos"
import { juegosDeSufijo } from "./comun"
import { parsearEspecie, stats1 } from "./especie"
import type { EntradaEspecie } from "./especie"
import { leerEspeciales } from "./especiales"
import { parsearEvolucion } from "./evolucion"
import { FORMAS, formaPorTexto } from "./formas"
import type { FormaDef } from "./formas"
import { parsearMovimiento, resolutor } from "./movimientos"
import { parsearMt } from "./mt"
import { destinosObtencion, parsearObtencion } from "./obtencion"
import { cargarPokeApi, descargarCsv, ORDEN_JUEGO, ordenVersionForma } from "./pokeapi"
import type { PokeApi } from "./pokeapi"
import { INSTRUCCIONES, nuevoContexto, tareaDe } from "./respuestas"
import type { Contexto, TipoPendiente } from "./respuestas"
import { conViaEvolucion } from "./via-evolucion"

export interface OpcionesExtraccion {
  sinModelos?: boolean
  refrescar?: string[]
  cliente?: Cliente
  ejecutarModelo?: OpcionesLlm["ejecutar"]
  dirData?: string // data
  dirInforme?: string // data-report
  /** Solo para los tests: listas inyectadas en lugar de `.wikidex-cache/listas.json`. */
  listas?: Record<Entidad, string[]>
  /** Solo para los tests: carpeta de los CSV de PokeAPI; con ella no se descarga nada. */
  dirCsv?: string
}

const GENS = [1, 2, 3, 4, 5] as const
const ORDINALES_GEN = ["primera", "segunda", "tercera", "cuarta", "quinta"]
const TITULO_MO = "Lista de MO por generación"
const TITULO_GEN1 = "Lista de Pokémon con sus características base en la primera generación"
const tituloMt = (g: number) => `Lista de MT de la ${ORDINALES_GEN[g - 1]} generación`
const SIN_DATOS: Marca = { estado: "sin_datos_en_origen" }
const NO_DISPONIBLE: Marca = { estado: "no_disponible" }

type Resultado = {
  pokemon: Pokemon[]
  movimientos: Movimiento[]
  mt: MtJson
  sinResolver: string[]
  avisos: string[]
  sinCuadro: string[]
  paginasFaltan: string[]
  ctx: Contexto
}

/** Juegos en los que existe una forma (paso 6 del brief). */
function existenciaDe(api: PokeApi, especie: string, def: FormaDef | null, subs: { sufijo: string }[]): (j: ClaveJuego) => boolean {
  if (!def) return () => true
  const orden = ordenVersionForma(api, def.pokeapi)
  const regla = (j: ClaveJuego) => orden === null || ORDEN_JUEGO[j] >= orden
  const propias = subs.flatMap((s) => {
    const d = juegosDeSufijo(s.sufijo)
    return d && d.forma !== null && formaPorTexto(especie, d.forma)?.slug === def.slug ? [d.juegos] : []
  })
  if (propias.length === 0) return regla
  const cubiertos = new Set(propias.flat())
  const gensConPropia = new Set([...cubiertos].map(genDe))
  return (j) => cubiertos.has(j) || (!gensConPropia.has(genDe(j)) && regla(j))
}

export async function extraerPokemon(op: OpcionesExtraccion = {}): Promise<{ peticiones: number; pokemon: number; movimientos: number }> {
  const dirData = op.dirData ?? "data"
  const dirInforme = op.dirInforme ?? "data-report"
  const cliente =
    op.cliente ??
    crearCliente({ alProgresar: (hechos, total, lote, lotes) => console.log(`lote ${lote}/${lotes} · ${hechos}/${total} páginas`) })
  const refrescar = new Set(op.refrescar ?? [])

  // 1. Carga
  const listas = op.listas ?? (await leerListas())
  const titulosMt = GENS.map(tituloMt)
  const paginas = await cliente.obtenerPaginas(
    [...listas.pokemon, ...listas.movimientos, ...titulosMt, TITULO_MO, TITULO_GEN1],
    { refrescar },
  )
  const entradaDe = (titulo: string, mapa: Map<string, PaginaCache> = paginas): EntradaEspecie | null => {
    const p = mapa.get(normalizarTitulo(titulo))
    return p && !("falta" in p) ? { titulo: p.titulo, revid: p.revid, wikitext: p.wikitext } : null
  }
  const textoDe = (titulo: string) => {
    const e = entradaDe(titulo)
    if (!e) throw new Error(`No existe en WikiDex: ${titulo}`)
    return e.wikitext
  }
  const gen1 = stats1(textoDe(TITULO_GEN1))
  const paginasMt = {
    gen: Object.fromEntries(GENS.flatMap((g) => (entradaDe(tituloMt(g)) ? [[g, textoDe(tituloMt(g))]] : []))) as Partial<Record<Gen, string>>,
    mo: textoDe(TITULO_MO),
  }
  const paginasFaltan: string[] = []
  const entradas = (titulos: string[]) =>
    titulos.flatMap((t) => {
      const e = entradaDe(t)
      if (!e) paginasFaltan.push(t)
      return e ? [e] : []
    })
  const entradasPokemon = entradas(listas.pokemon)
  const entradasMov = entradas(listas.movimientos)

  // 2. Subpáginas de movimientos por nivel (las que falten, en lotes de 50 dentro del cliente)
  const subsDe = new Map(entradasPokemon.map((e) => [e.titulo, subpaginas(e)]))
  const titulosSubs = [...new Set([...subsDe.values()].flatMap((s) => s.map((x) => x.titulo)))]
  const paginasSubs = await cliente.obtenerPaginas(titulosSubs, { refrescar })
  const subs = new Map<string, string | null>(titulosSubs.map((t) => [t, entradaDe(t, paginasSubs)?.wikitext ?? null]))
  const subsInexistentes = titulosSubs.filter((t) => subs.get(t) === null)

  // 3. PokeAPI
  if (!op.dirCsv) await descargarCsv()
  const api = await cargarPokeApi(op.dirCsv)

  const objetos = new Set(listas.objetos.map(normalizar))
  const titulosLugar = listas.lugares.map((titulo) => ({ titulo, slug: titulo }))
  const directos = mapaLugares(titulosLugar, new Map()).mapa
  const pedidosLugar = [...new Set(destinosObtencion(entradasPokemon, directos).map(normalizarTitulo))]
  console.log(`títulos pedidos para resolver lugares de obtención: ${pedidosLugar.length}`)
  const paginasLugar = await cliente.obtenerPaginas(pedidosLugar, { refrescar })
  const { mapa: lugares, ambiguas } = mapaLugares(titulosLugar, titulosFinales(paginasLugar, pedidosLugar))

  // 4 y 5. Una pasada de todos los parsers
  function pasada(ctx: Contexto): Resultado {
    const avisos = ambiguas.map((clave) => `Clave de lugar ambigua: «${clave}»`)
    const sinCuadro: string[] = []
    const movBase = entradasMov.flatMap((e) => {
      const m = parsearMovimiento(e, ctx)
      if (!m) sinCuadro.push(e.titulo)
      return m ? [m] : []
    })
    const resolver = resolutor(movBase)
    const { mt, sinResolver } = parsearMt(paginasMt, resolver)

    const datos = entradasPokemon.map((e) => ({ e, especie: parsearEspecie(e, ctx, api, gen1) }))
    const especies = new Map<string, { slug: string; nacional: number; generacion: Gen }>()
    for (const { e, especie } of datos) {
      const base = especie.pokemon.find((p) => p.slug === p.especie)!
      for (const k of [e.titulo, base.nombre]) especies.set(normalizar(k), { slug: base.slug, nacional: base.nacional, generacion: base.generacion })
    }

    const pokemon: Pokemon[] = []
    for (const { e, especie } of datos) {
      const base = especie.pokemon.find((p) => p.slug === p.especie)!
      const evolucion = parsearEvolucion(e, ctx, especies, objetos, api)
      const obtencion = parsearObtencion(e, ctx, lugares, base.generacion)
      const especiales = leerEspeciales(e.wikitext, resolver)
      const subsPagina = subsDe.get(e.titulo) ?? []
      for (const p of especie.pokemon) {
        const def = FORMAS[p.especie]?.find((d) => d.slug === p.slug) ?? null
        const r = parsearAprendizaje(e, def, subs, mt, resolver, existenciaDe(api, p.especie, def, subsPagina), p.generacion)
        avisos.push(...r.avisos)
        pokemon.push({ ...p, evolucion, obtencion: p.slug === p.especie ? obtencion : null, movimientos: r.movimientos, especiales })
      }
    }
    pokemon.sort((a, b) => a.nacional - b.nacional || a.formas.findIndex((f) => f.slug === a.slug) - b.formas.findIndex((f) => f.slug === b.slug))

    const movimientos = aprendizajeInverso(movBase, pokemon, avisos)
    return { pokemon, movimientos, mt, sinResolver, avisos, sinCuadro, paginasFaltan, ctx }
  }

  const primera = pasada(nuevoContexto())
  const respuestas = new Map<string, unknown | null>()
  for (const tipo of ["nota", "evolucion", "obtencion"] as const satisfies readonly TipoPendiente[]) {
    const pend = primera.ctx.pendientes.filter((p) => p.tipo === tipo)
    if (pend.length === 0) continue
    if (op.sinModelos) {
      for (const p of pend) respuestas.set(p.id, null)
      continue
    }
    const res = await ejecutarLlm(INSTRUCCIONES[tipo], pend.map(tareaDe), { ejecutar: op.ejecutarModelo })
    for (const p of pend) {
      const r = res.get(p.id)
      respuestas.set(p.id, r?.ok ? r.valor : null)
    }
  }
  const final = pasada(nuevoContexto(respuestas))
  const { pokemon, movimientos, mt } = final
  final.avisos.push(...final.ctx.avisos)
  const especiesBase = new Map(pokemon.filter((p) => p.slug === p.especie).map((p) => [p.nacional, p]))
  const padres = new Map(api.tablas.pokemon_species.map((fila) => [Number(fila.id), Number(fila.evolves_from_species_id)]))
  for (const p of pokemon) {
    p.obtencion = conViaEvolucion(p, especiesBase.get(padres.get(p.nacional) ?? 0))
  }

  // 10. Pokédex regional corregida con PokeAPI
  const regional = corregirRegional(api, pokemon)

  // 8. Escritura
  const indice: PokemonIndice[] = pokemon.map((p) => ({
    slug: p.slug,
    nacional: p.nacional,
    nombre: p.nombre,
    forma: p.forma,
    especie: p.especie,
    sprite: p.sprite,
    regional: p.regional,
    porGen: Object.fromEntries(
      GENS.map((g) => {
        const d = p.porGen[String(g) as ClaveGen]
        return [String(g), esMarca(d) ? d : { tipos: d.tipos, gruposHuevo: d.gruposHuevo }]
      }),
    ) as PokemonIndice["porGen"],
  }))
  const ordenadas = [...movimientos].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
  const indiceMov: MovimientoIndice[] = ordenadas.map((m) => ({ slug: m.slug, nombre: m.nombre, nombrePorGen: m.nombrePorGen, porGen: m.porGen }))

  for (const p of pokemon) await escribirAtomico(path.join(dirData, "pokemon", `${p.slug}.json`), json(p))
  for (const m of ordenadas) await escribirAtomico(path.join(dirData, "movimientos", `${m.slug}.json`), json(m))
  await escribirAtomico(path.join(dirData, "pokemon.json"), json(indice))
  await escribirAtomico(path.join(dirData, "movimientos.json"), json(indiceMov))
  await escribirAtomico(path.join(dirData, "mt.json"), json(mt))
  for (const [carpeta, slugs] of [["pokemon", pokemon.map((p) => p.slug)], ["movimientos", movimientos.map((m) => m.slug)]] as const) {
    const escritos = new Set(slugs.map((s) => `${s}.json`))
    await mkdir(path.join(dirData, carpeta), { recursive: true })
    for (const f of await readdir(path.join(dirData, carpeta))) if (f.endsWith(".json") && !escritos.has(f)) await rm(path.join(dirData, carpeta, f))
  }

  // 9. Informes
  await escribirAtomico(path.join(dirInforme, "pokemon.md"), informe(final, subsInexistentes, respuestas, !!op.sinModelos, regional))
  await escribirAtomico(path.join(dirInforme, "conflictos.md"), cruzar(api, pokemon, movimientos, regional))
  const filas = <T extends { fuente: { titulo: string } }>(xs: T[]) => xs.map((x) => ({ titulo: x.fuente.titulo, datos: x }))
  await escribirAtomico(path.join(dirInforme, "muestra-pokemon.html"), renderMuestra("pokemon", filas(pokemon)))
  await escribirAtomico(path.join(dirInforme, "muestra-movimientos.html"), renderMuestra("movimientos", filas(ordenadas)))

  return { peticiones: cliente.peticiones(), pokemon: pokemon.length, movimientos: movimientos.length }
}

/** Paso 7: lo que cada Pokémon aprende, visto desde el movimiento. */
function aprendizajeInverso(base: Omit<Movimiento, "aprenden">[], pokemon: Pokemon[], avisos: string[]): Movimiento[] {
  const vacio = (): Aprenden => ({ nivel: [], mt: [], huevo: [], tutor: [] })
  const porSlug = new Map<string, Record<ClaveJuego, Aprenden | Marca>>()
  for (const m of base) {
    const v = {} as Record<ClaveJuego, Aprenden | Marca>
    for (const j of JUEGOS) v[j.clave] = j.spinoff ? SIN_DATOS : genDe(j.clave) < m.generacion ? NO_DISPONIBLE : vacio()
    porSlug.set(m.slug, v)
  }
  const orden = new Map(pokemon.map((p, i) => [p.slug, i]))
  for (const p of pokemon) {
    for (const j of JUEGOS_PRINCIPALES) {
      const v = enJuego(p.movimientos as PorJuego<Aprendizaje>, j)
      if (esMarca(v)) continue
      const destino = (slug: string): Aprenden | null => {
        const a = porSlug.get(slug)?.[j]
        if (!a) return null
        if (esMarca(a)) {
          avisos.push(`${p.slug} · ${j}: aprende ${slug}, que no existe en ese juego (${a.estado})`)
          return null
        }
        return a
      }
      const unico = (lista: string[], x: string) => {
        if (!lista.includes(x)) lista.push(x)
      }
      if (Array.isArray(v.nivel)) for (const [n, s] of v.nivel) destino(s)?.nivel.push([p.slug, n])
      if (Array.isArray(v.mt)) for (const [, s] of v.mt) { const a = destino(s); if (a) unico(a.mt, p.slug) }
      if (Array.isArray(v.huevo)) for (const s of v.huevo) { const a = destino(s); if (a) unico(a.huevo, p.slug) }
      for (const s of v.tutor) { const a = destino(s); if (a) unico(a.tutor, p.slug) }
    }
  }
  return base.map((m) => {
    const aprenden = porSlug.get(m.slug)!
    for (const j of JUEGOS_PRINCIPALES) {
      const a = aprenden[j]
      if (!esMarca(a)) a.nivel.sort((x, y) => orden.get(x[0])! - orden.get(y[0])! || x[1] - y[1])
    }
    // Un juego con exactamente el mismo valor que uno anterior apunta a él.
    const vistos = new Map<string, ClaveJuego>()
    for (const j of JUEGOS_PRINCIPALES) {
      const a = aprenden[j]
      if (esMarca(a)) continue
      const k = JSON.stringify(a)
      const antes = vistos.get(k)
      if (antes) (aprenden as Record<ClaveJuego, Aprenden | Marca | { igualQue: ClaveJuego }>)[j] = { igualQue: antes }
      else vistos.set(k, j)
    }
    return { ...m, aprenden: aprenden as Movimiento["aprenden"] }
  })
}

// ---------------------------------------------------------------------------------------------
// Informe

type Estado = "ok" | "igualQue" | "no_disponible" | "sin_datos_en_origen" | "sin_estructurar"
const ESTADOS: Estado[] = ["ok", "igualQue", "no_disponible", "sin_datos_en_origen", "sin_estructurar"]

function estadoDe(v: unknown): Estado {
  if (typeof v === "object" && v !== null && "igualQue" in v) return "igualQue"
  return esMarca(v) ? v.estado : "ok"
}

function tablaEstados(titulo: string, filas: Map<string, Record<Estado, number>>): string[] {
  const celda = (n: number, total: number) => `${n} (${total === 0 ? 0 : ((100 * n) / total).toFixed(1)}%)`
  return [
    `### ${titulo}`,
    "",
    `| | ${ESTADOS.join(" | ")} | total |`,
    `|---|${ESTADOS.map(() => "---:").join("|")}|---:|`,
    ...[...filas].map(([k, r]) => {
      const total = ESTADOS.reduce((s, e) => s + r[e], 0)
      return `| ${k} | ${ESTADOS.map((e) => celda(r[e], total)).join(" | ")} | ${total} |`
    }),
    "",
  ]
}

function informe(r: Resultado, subsInexistentes: string[], respuestas: Map<string, unknown | null>, sinModelos: boolean, regional: CorreccionRegional[]): string {
  const { pokemon, movimientos } = r
  const bases = pokemon.filter((p) => p.slug === p.especie)
  const nuevaFila = () => Object.fromEntries(ESTADOS.map((e) => [e, 0])) as Record<Estado, number>
  const tabla = (titulo: string, claves: string[], valores: (clave: string) => unknown[]) =>
    tablaEstados(titulo, new Map(claves.map((k) => [k, valores(k).reduce<Record<Estado, number>>((a, v) => ((a[estadoDe(v)]++), a), nuevaFila())])))
  const juegos = JUEGOS.map((j) => j.clave)
  const gens = GENS.map(String)

  const sinEstructurar = new Map<string, string[]>()
  const marcar = (pagina: string, campo: string, donde: string) => {
    const k = `${pagina} · ${campo}`
    sinEstructurar.set(k, [...(sinEstructurar.get(k) ?? []), donde])
  }
  const sinSprite = new Map<string, Set<string>>()
  for (const p of bases) {
    for (const j of juegos) if (estadoDe(p.obtencion?.[j]) === "sin_estructurar") marcar(p.slug, "obtención", j)
    for (const rama of p.evolucion.flat()) {
      for (const g of gens) {
        const c = rama.condicion?.[g as ClaveGen]
        if (estadoDe(c) === "sin_estructurar") marcar(`${p.slug}→${rama.slug}`, "evolución", `Gen ${g}`)
        if (c && !esMarca(c) && c.objeto && c.objeto.sprite === null) sinSprite.set(c.objeto.nombre, (sinSprite.get(c.objeto.nombre) ?? new Set()).add(p.slug))
      }
    }
  }
  for (const p of pokemon) {
    for (const j of juegos) {
      const v = p.movimientos[j]
      if (esMarca(v) || "igualQue" in v) continue
      for (const campo of ["nivel", "mt", "huevo"] as const) if (estadoDe(v[campo]) === "sin_estructurar") marcar(p.slug, campo, j)
    }
  }
  for (const m of movimientos) for (const g of gens) if (estadoDe(m.porGen[g as ClaveGen]) === "sin_estructurar") marcar(m.slug, "datos", `Gen ${g}`)

  const porTipo = (tipo: TipoPendiente) => {
    const ids = [...respuestas.keys()].filter((id) => id.startsWith(`${tipo}:`))
    const resueltos = ids.filter((id) => respuestas.get(id) !== null && respuestas.get(id) !== undefined).length
    return `${tipo}: ${ids.length} consultas, ${resueltos} resueltas por el modelo, ${ids.length - resueltos} sin respuesta`
  }
  const lista = (titulo: string, items: string[]) => [`### ${titulo} (${items.length})`, "", ...items.map((i) => `- ${i}`), ""]
  const sinSpriteItems = [...sinSprite].map(([n, ps]) => `${n} (${[...ps].join(", ")})`)

  return [
    "# Informe de Pokémon y movimientos",
    "",
    "## Recuentos",
    "",
    `- Pokémon: ${bases.length} formas base o sin formas, ${pokemon.length} entradas`,
    `- Movimientos: ${movimientos.length}`,
    `- Modelos: ${sinModelos ? "desactivados (--sin-modelos)" : "activados"}`,
    `- Notas resueltas por regex: ${r.ctx.porRegex}`,
    `- ${porTipo("nota")}`,
    `- ${porTipo("evolucion")}`,
    `- ${porTipo("obtencion")}`,
    "",
    "## Por campo",
    "",
    ...tabla("Obtención por juego (formas base)", juegos, (j) => bases.map((p) => p.obtencion?.[j as ClaveJuego])),
    ...tabla("Condición de evolución por generación (formas base, ramas con condición)", gens, (g) =>
      bases.flatMap((p) => p.evolucion.flat().flatMap((rama) => (rama.condicion ? [rama.condicion[g as ClaveGen]] : []))),
    ),
    ...tabla("Nivel por juego (todas las entradas)", juegos, (j) =>
      pokemon.map((p) => {
        const v = p.movimientos[j as ClaveJuego]
        return esMarca(v) || "igualQue" in v ? v : v.nivel
      }),
    ),
    ...tabla("Stats por generación (todas las entradas)", gens, (g) => pokemon.map((p) => {
      const d = p.porGen[g as ClaveGen]
      return esMarca(d) ? d : d.stats
    })),
    "## Listas",
    "",
    ...lista("Lo sin_estructurar (página · campo: juego o generación)", [...sinEstructurar].map(([k, v]) => `${k}: ${v.join(", ")}`)),
    ...lista("Nombres de movimiento sin resolver en las listas de MT y MO", r.sinResolver),
    ...lista("Subpáginas que no existen", subsInexistentes),
    ...lista("Páginas de las listas que no existen", r.paginasFaltan),
    ...lista("Páginas de movimientos sin Cuadro Movimiento (omitidas)", r.sinCuadro),
    ...lista("Avisos", r.avisos),
    ...lista("Objetos sin sprite", sinSpriteItems),
    ...lista("Pokédex regional corregida con PokeAPI (detalle en conflictos.md)", regional.map((c) => `${c.slug} · ${c.juego}: ${c.wikidex ?? "sin número"} → ${c.pokeapi ?? "sin corregir"}`)),
  ].join("\n")
}
