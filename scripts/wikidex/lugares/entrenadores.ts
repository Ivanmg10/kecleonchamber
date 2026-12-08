import { enJuego } from "../../../data/enJuego"
import type { ClaveJuego } from "../../../data/juegos"
import type { Entrenador, Lugar, PokemonDeEntrenador } from "../../../data/tipos"
import { juegosDeMarca, limpiar, normalizar, numero } from "../comun"
import { plantillasLlamadas } from "../wikitext"
import { nombreYEnlace, sexoDe } from "./comun"
import type { ContextoLugar } from "./comun"
import { juegosDelBloque, seccionesConJuegos } from "./objetos"

// Nombres normalizados de movimientos de Gen VI+ vistos en la extracción real.
const MOVIMIENTOS_FUERA: readonly string[] = [
  "beso drenaje", "brillo magico", "fuerza lunar", "voz cautivadora", "puno incremento", "gota vital",
]

export const MOVIMIENTOS_OSCUROS: readonly string[] = [
  "Ataque oscuro", "Muda oscura", "Vigor oscuro", "Carga oscura", "Traba oscura", "Bruma oscura",
  "Onda oscura", "Cielo oscuro", "Rabia oscura", "Tifón oscuro", "Miedo oscuro", "Ocaso oscuro",
  "Brío oscuro", "Fin oscuro", "Mitad oscura", "Soplo oscuro", "Hielo oscuro", "Rayo oscuro", "Fuego oscuro",
]

export function juegoDeGenEntr(valor: string): "colosseum" | "xd" | null {
  const juego = normalizar(valor)
  return juego === "colosseum" || juego === "xd" ? juego : null
}

export function entrenadoresDeAura(lugares: readonly Lugar[], juego: "colosseum" | "xd"): Entrenador[] {
  return lugares.filter(({ regiones }) => regiones.includes("aura")).flatMap(({ entrenadores }) => {
    try {
      const bloque = enJuego(entrenadores, juego)
      return Array.isArray(bloque) ? bloque : []
    } catch {
      // El gate de igualQue señala los destinos inválidos.
      return []
    }
  })
}

export function oscurosDistintos(entrenadores: readonly Entrenador[]): number {
  const oscuros = new Set<string>()
  for (const { equipo } of entrenadores) {
    for (const { slug, oscuro } of equipo) if (oscuro && slug !== null) oscuros.add(slug)
  }
  return oscuros.size
}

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
      oscuro: normalizar(campos[`OscuroP${n}`] ?? "") === "si",
      movimientos,
    })
  }
  return equipo
}

export function leerEntrenadores(wikitexto: string, ctx: ContextoLugar): Map<ClaveJuego, Entrenador[]> {
  const resultado = new Map<ClaveJuego, Entrenador[]>()
  for (const { cuerpo, titulo, titulos, juegos } of seccionesConJuegos(wikitexto, ctx)) {
    const plantillas = plantillasLlamadas(cuerpo, "TE/Entrenador")
    if (!plantillas.length) continue
    let juegosBloque: readonly ClaveJuego[] | undefined

    const titulosNormalizados = titulos.map((texto) => normalizar(limpiar(texto)))
    const lider = titulosNormalizados.includes("lider")
    const revancha = titulosNormalizados.some((texto) => texto.includes("revancha"))
    for (const { nombrados } of plantillas) {
      const juego = juegoDeGenEntr(nombrados.GenEntr ?? "")
      const marca = juegosDeMarca(nombrados.EdPok ?? "")
      const candidatos = juego === null ? juegosBloque ??= juegosDelBloque(juegos, ctx, titulo, "entrenadores") : [juego]
      const ediciones = candidatos.filter((edicion) => ctx.juegosDelLugar.includes(edicion)
        && (juego !== null || marca === null || marca.includes(edicion)))
      if (!ediciones.length) continue
      const clase = limpiar((nombrados.Entrenador ?? "").split("{{!}}", 1)[0])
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
