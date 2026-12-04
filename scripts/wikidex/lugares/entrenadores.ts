import type { ClaveJuego } from "../../../data/juegos"
import type { Entrenador, PokemonDeEntrenador } from "../../../data/tipos"
import { juegosDeMarca, limpiar, normalizar, numero } from "../comun"
import { plantillasLlamadas } from "../wikitext"
import { nombreYEnlace, sexoDe } from "./comun"
import type { ContextoLugar } from "./comun"
import { juegosDelBloque, seccionesConJuegos } from "./objetos"

// Nombres normalizados de movimientos de Gen VI+ vistos en la extracción real.
const MOVIMIENTOS_FUERA: readonly string[] = [
  "beso drenaje", "brillo magico", "fuerza lunar", "voz cautivadora", "puno incremento", "gota vital",
]

function leerEquipo(campos: Record<string, string>, ctx: ContextoLugar, entrenador: string): PokemonDeEntrenador[] | null {
  const miembros: { n: number; slug: string; nombre: string }[] = []
  for (let n = 1; n <= 6; n++) {
    const { nombre, enlace } = nombreYEnlace(campos[`P${n}`] ?? "")
    if (!nombre) continue
    const slug = ctx.resolverPokemon(enlace)
    if (slug === null) {
      ctx.avisos.push(`${ctx.titulo}: entrenador «${entrenador}» descartado por un Pokémon fuera de Gen I–V: «${nombre}»`)
      return null
    }
    miembros.push({ n, slug, nombre })
  }

  const equipo: PokemonDeEntrenador[] = []
  for (const { n, slug, nombre } of miembros) {
    const movimientos: PokemonDeEntrenador["movimientos"] = []
    for (let m = 1; m <= 4; m++) {
      const movimiento = nombreYEnlace(campos[`M${m}P${n}`] ?? "")
      if (!movimiento.nombre) continue
      const slugMovimiento = ctx.resolverMovimiento(movimiento.enlace)
      if (slugMovimiento === null) {
        if (MOVIMIENTOS_FUERA.includes(normalizar(movimiento.nombre))) {
          ctx.avisos.push(`${ctx.titulo}: entrenador «${entrenador}» descartado por un movimiento fuera de Gen I–V: «${movimiento.nombre}»`)
          return null
        }
        ctx.avisos.push(`${ctx.titulo}: movimiento sin resolver «${movimiento.enlace}»`)
      }
      movimientos.push({ nombre: movimiento.nombre, slug: slugMovimiento })
    }

    equipo.push({
      slug,
      nombre,
      nivel: numero(campos[`NvP${n}`] ?? ""),
      sexo: sexoDe(campos[`GP${n}`] ?? ""),
      objeto: limpiar(campos[`ObjP${n}`] ?? "") || null,
      habilidad: limpiar(campos[`HabP${n}`] ?? "") || null,
      movimientos,
    })
  }
  return equipo
}

export function leerEntrenadores(wikitexto: string, ctx: ContextoLugar): Map<ClaveJuego, Entrenador[]> {
  const resultado = new Map<ClaveJuego, Entrenador[]>()
  for (const { cuerpo, titulo, titulos, juegos } of seccionesConJuegos(wikitexto, ctx)) {
    if (juegos?.length === 0) continue
    const plantillas = plantillasLlamadas(cuerpo, "TE/Entrenador")
    if (!plantillas.length) continue
    const juegosBloque = juegosDelBloque(juegos, ctx, titulo, "entrenadores")
    if (!juegosBloque.length) continue

    const titulosNormalizados = titulos.map((texto) => normalizar(limpiar(texto)))
    const lider = titulosNormalizados.includes("lider")
    const revancha = titulosNormalizados.some((texto) => texto.includes("revancha"))
    for (const { nombrados } of plantillas) {
      const marca = juegosDeMarca(nombrados.EdPok ?? "")
      const ediciones = juegosBloque.filter((juego) => ctx.juegosDelLugar.includes(juego) && (marca === null || marca.includes(juego)))
      if (!ediciones.length) continue
      const clase = limpiar(nombrados.Entrenador ?? "")
      const nombre = limpiar(nombrados.Nombre ?? "") || null
      const equipo = leerEquipo(nombrados, ctx, [clase, nombre].filter(Boolean).join(" "))
      if (equipo === null) continue
      const entrenador: Entrenador = {
        clase,
        nombre,
        especialidad: limpiar(nombrados.Especialidad ?? "") || null,
        lider,
        revancha,
        dinero: numero(nombrados.Ganancias ?? ""),
        equipo,
      }
      for (const juego of ediciones) {
        const anteriores = resultado.get(juego)
        if (anteriores) anteriores.push(entrenador)
        else resultado.set(juego, [entrenador])
      }
    }
  }
  return resultado
}
