import type { ClaveJuego } from "../../../data/juegos"
import type { Encuentro, MetodoEncuentro, Momento } from "../../../data/tipos"
import { juegosDeMarca, limpiar, normalizar, tablas } from "../comun"
import { plantillas, secciones } from "../wikitext"
import {
  CABECERAS_CONDICION, CABECERAS_FUERA, CABECERAS_OBJETO, CABECERAS_TIENDA, METODOS,
  canaDe, juegosDeTitulo, momentoDe, nivelDe, nombreYEnlace, porcentajeDe,
} from "./comun"
import type { ContextoLugar } from "./comun"
import type { Seccion } from "../wikitext"

const ENCABEZADO = "TP/Encabezado"
const PREFIJO_ENCABEZADO = ENCABEZADO + "/"
const PREFIJO_ENTRADA = "TP/Entrada "

function resolverSlug(nombre: string, ctx: ContextoLugar): string | null {
  let candidato = nombre
  while (candidato) {
    const slug = ctx.resolverPokemon(candidato)
    if (slug !== null) return slug
    candidato = candidato.replace(/\s*\S+$/, "")
  }
  ctx.avisos.push(`${ctx.titulo}: Pokémon sin resolver en encuentros: «${nombre}»`)
  return null
}

function leerPokeEspacios(cabeceras: Seccion[], ctx: ContextoLugar, resultado: Map<ClaveJuego, Encuentro[]>): void {
  for (const { nivel: profundidad, titulo, cuerpo } of cabeceras) {
    if (profundidad !== 2) continue
    const juegos = juegosDeTitulo(titulo, ctx.juegosDelLugar)
      ?.filter((juego) => ctx.juegosDelLugar.includes(juego)) ?? ctx.juegosDelLugar
    if (!juegos.length) continue
    for (const { filas } of tablas(cuerpo, "tabpokemon")) {
      for (const [, pokemon, , nivelCrudo, porcentajeCrudo] of filas) {
        if (!pokemon || !nivelCrudo || !porcentajeCrudo) continue
        const { nombre, enlace } = nombreYEnlace(pokemon.contenido)
        const { nivel, texto: nivelTexto } = nivelDe(nivelCrudo.contenido)
        const { porcentaje, texto: porcentajeTexto } = porcentajeDe(porcentajeCrudo.contenido)
        const encuentro: Encuentro = {
          slug: ctx.resolverPokemon(enlace), nombre, metodo: "poke-espacio",
          momento: null, cana: null, nivel, nivelTexto, porcentaje, porcentajeTexto, condicion: limpiar(titulo),
        }
        if (encuentro.slug === null) ctx.avisos.push(`${ctx.titulo}: Pokémon sin resolver en encuentros: «${nombre}»`)
        for (const juego of juegos) {
          const anteriores = resultado.get(juego)
          if (anteriores) anteriores.push(encuentro)
          else resultado.set(juego, [encuentro])
        }
      }
    }
  }
}

export function leerEncuentros(wikitexto: string, ctx: ContextoLugar): Map<ClaveJuego, Encuentro[]> {
  const resultado = new Map<ClaveJuego, Encuentro[]>()
  const { juegosDelLugar } = ctx
  const cabeceras = secciones(wikitexto)
  const ruta: { nivel: number; juegos: ClaveJuego[] | null }[] = []
  let siguienteSeccion = 0
  let metodo: MetodoEncuentro | null = null
  let momento: Momento | null = null
  let condicion: string | null = null
  let ignorar = false

  for (const plantilla of plantillas(wikitexto)) {
    while (siguienteSeccion < cabeceras.length && cabeceras[siguienteSeccion].inicio <= plantilla.inicio) {
      const { nivel, titulo } = cabeceras[siguienteSeccion++]
      while (ruta.length && ruta[ruta.length - 1].nivel >= nivel) ruta.pop()
      const juegos = juegosDeTitulo(titulo, juegosDelLugar)?.filter((juego) => juegosDelLugar.includes(juego))
        ?? ruta[ruta.length - 1]?.juegos ?? null
      ruta.push({ nivel, juegos })
    }

    const juegosSeccion = ruta[ruta.length - 1]?.juegos ?? null
    const { nombre: llamada, posicionales } = plantilla
    if (juegosSeccion?.length === 0 || llamada === ENCABEZADO || llamada === "TP/Fin") {
      metodo = momento = condicion = null
      ignorar = false
      continue
    }

    if (llamada.startsWith(PREFIJO_ENCABEZADO)) {
      const cabecera = llamada.slice(PREFIJO_ENCABEZADO.length)
      const clave = normalizar(cabecera)
      ignorar = false
      momento = momentoDe(posicionales[0] ?? "")
      if (Object.hasOwn(METODOS, clave)) {
        metodo = METODOS[clave]
      } else if (CABECERAS_CONDICION.includes(clave)) {
        condicion = limpiar(cabecera)
      } else {
        metodo = condicion = null
        ignorar = !CABECERAS_TIENDA.includes(clave) && !CABECERAS_OBJETO.includes(clave)
        if (ignorar && !CABECERAS_FUERA.includes(clave)) {
          ctx.avisos.push(`${ctx.titulo}: cabecera de encuentros desconocida «${cabecera}»`)
        }
      }
      continue
    }

    if (ignorar || !llamada.startsWith(PREFIJO_ENTRADA)) continue
    const juegos = juegosDeMarca(llamada.slice(PREFIJO_ENTRADA.length))
    if (!juegos) {
      ctx.avisos.push(`${ctx.titulo}: abreviatura de encuentros desconocida en «${llamada}»`)
      continue
    }
    const { nombre } = nombreYEnlace(posicionales[0] ?? "")
    if (!metodo) {
      ctx.avisos.push(`${ctx.titulo}: encuentro sin método para «${nombre}»`)
      continue
    }
    const columnas: string[] = []
    for (const valor of posicionales.slice(1)) {
      const marca = normalizar(valor)
      if (marca !== "si" && marca !== "no") break
      columnas.push(marca)
    }
    if (columnas.length !== juegos.length) {
      ctx.avisos.push(`${ctx.titulo}: «${nombre}» en ${llamada} tiene ${columnas.length} columnas Sí/No, se esperaban ${juegos.length}`)
      continue
    }

    const juegosFila = juegos.filter((juego, i) => columnas[i] === "si" && ctx.juegosDelLugar.includes(juego))
    if (juegosFila.length === 0) continue

    const [nivelCrudo = "", porcentajeCrudo = "", canaCruda = ""] = posicionales.slice(1 + columnas.length)
    const { nivel, texto: nivelTexto } = nivelDe(nivelCrudo)
    const { porcentaje, texto: porcentajeTexto } = porcentajeDe(porcentajeCrudo)
    const encuentro: Encuentro = {
      slug: resolverSlug(nombre, ctx), nombre, metodo, momento, cana: canaDe(canaCruda),
      nivel, nivelTexto, porcentaje, porcentajeTexto, condicion,
    }
    for (const juego of juegosFila) {
      const filas = resultado.get(juego)
      if (filas) filas.push(encuentro)
      else resultado.set(juego, [encuentro])
    }
  }
  if (ctx.titulo === "Poké espacio") leerPokeEspacios(cabeceras, ctx, resultado)
  return resultado
}
