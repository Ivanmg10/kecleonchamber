import type { ClaveJuego } from "../../../data/juegos"
import type { Encuentro, MetodoEncuentro, Momento } from "../../../data/tipos"
import { juegosDeMarca, limpiar, normalizar, tablas } from "../comun"
import { plantillas, rangosPlantillas, secciones, textoLimpio } from "../wikitext"
import {
  CABECERAS_CONDICION, CABECERAS_FUERA, CABECERAS_OBJETO, CABECERAS_TIENDA, METODOS,
  canaDe, juegosDeTitulo, momentoDe, nivelDe, nombreYEnlace, porcentajeDe,
} from "./comun"
import type { ContextoLugar } from "./comun"
import type { Seccion } from "../wikitext"

const ENCABEZADO = "TP/Encabezado"
const PREFIJO_ENCABEZADO = ENCABEZADO + "/"
const PREFIJO_ENTRADA = "TP/Entrada "

function limpiarZona(texto: string): string {
  let sinPlantillas = ""
  let cursor = 0
  for (const [inicio, fin] of rangosPlantillas(texto)) {
    if (inicio < cursor) continue
    sinPlantillas += texto.slice(cursor, inicio)
    cursor = fin
  }
  return textoLimpio(sinPlantillas + texto.slice(cursor))
    .replace(/\s+/g, " ").replace(/:$/, "").trim().replace(/\p{L}/u, (letra) => letra.toUpperCase())
}

function leerEtiquetasZona(wikitexto: string, juegosDelLugar: readonly ClaveJuego[]): { inicio: number; texto: string }[] {
  const etiquetas: { inicio: number; texto: string }[] = []
  const rangos = rangosPlantillas(wikitexto)
  let siguientePlantilla = 0
  let finPlantilla = 0
  for (const { index, 1: etiqueta } of wikitexto.matchAll(/^;([^\r\n]*)/gm)) {
    while (siguientePlantilla < rangos.length && rangos[siguientePlantilla][0] < index) {
      finPlantilla = Math.max(finPlantilla, rangos[siguientePlantilla++][1])
    }
    if (index >= finPlantilla) {
      const texto = juegosDeTitulo(etiqueta, juegosDelLugar) === null ? limpiarZona(etiqueta) : ""
      etiquetas.push({ inicio: index, texto })
    }
  }
  return etiquetas
}

function seguirSecciones(
  cabeceras: Seccion[], etiquetas: ReturnType<typeof leerEtiquetasZona>, juegosDelLugar: readonly ClaveJuego[],
) {
  const ruta: { nivel: number; juegos: ClaveJuego[] | null; zona: string; inicio: number }[] = []
  let siguienteSeccion = 0
  let siguienteEtiqueta = 0
  let etiqueta: (typeof etiquetas)[number] | undefined
  return (posicion: number) => {
    while (siguienteSeccion < cabeceras.length && cabeceras[siguienteSeccion].inicio <= posicion) {
      const { nivel, titulo, inicio } = cabeceras[siguienteSeccion++]
      while (ruta.length && ruta[ruta.length - 1].nivel >= nivel) ruta.pop()
      const padre = ruta.at(-1)
      const juegosTitulo = juegosDeTitulo(titulo, juegosDelLugar)
      const juegos = juegosTitulo?.filter((juego) => juegosDelLugar.includes(juego)) ?? padre?.juegos ?? null
      const subtitulo = nivel >= 3 && juegosTitulo === null ? limpiarZona(titulo) : ""
      const zona = [padre?.zona, normalizar(subtitulo) === "pokemon" ? "" : subtitulo].filter(Boolean).join(" · ")
      ruta.push({ nivel, juegos, zona, inicio })
      etiqueta = undefined
      while (siguienteEtiqueta < etiquetas.length && etiquetas[siguienteEtiqueta].inicio < inicio) siguienteEtiqueta++
    }
    while (siguienteEtiqueta < etiquetas.length && etiquetas[siguienteEtiqueta].inicio < posicion) {
      etiqueta = etiquetas[siguienteEtiqueta++]
    }
    const seccion = ruta.at(-1)
    return {
      juegos: seccion?.juegos ?? null,
      zona: [seccion?.zona, etiqueta?.texto].filter(Boolean).join(" · "),
      inicioSubseccion: etiqueta?.texto ? etiqueta.inicio : seccion?.inicio,
    }
  }
}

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

function leerPokeEspacios(
  wikitexto: string, cabeceras: Seccion[], seccionEn: ReturnType<typeof seguirSecciones>,
  ctx: ContextoLugar, resultado: Map<ClaveJuego, Encuentro[]>,
): void {
  for (const { nivel: profundidad, titulo, cuerpo, inicio } of cabeceras) {
    if (profundidad !== 2) continue
    const juegos = juegosDeTitulo(titulo, ctx.juegosDelLugar)
      ?.filter((juego) => ctx.juegosDelLugar.includes(juego)) ?? ctx.juegosDelLugar
    if (!juegos.length) continue
    const inicioCuerpo = wikitexto.indexOf("\n", inicio) + 1
    for (const { filas, inicio: inicioTabla } of tablas(cuerpo, "tabpokemon")) {
      const { zona } = seccionEn(inicioCuerpo + inicioTabla)
      for (const [, pokemon, , nivelCrudo, porcentajeCrudo] of filas) {
        if (!pokemon || !nivelCrudo || !porcentajeCrudo) continue
        const { nombre, enlace } = nombreYEnlace(pokemon.contenido)
        const { nivel, texto: nivelTexto } = nivelDe(nivelCrudo.contenido)
        const { porcentaje, texto: porcentajeTexto } = porcentajeDe(porcentajeCrudo.contenido)
        const encuentro: Encuentro = {
          slug: ctx.resolverPokemon(enlace), nombre, metodo: "poke-espacio",
          momento: null, cana: null, nivel, nivelTexto, porcentaje, porcentajeTexto, condicion: limpiar(titulo),
          ...(zona ? { zona } : {}),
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

export function leerEncuentros(
  wikitexto: string, ctx: ContextoLugar, imagenesZona?: Map<string, string>,
): Map<ClaveJuego, Encuentro[]> {
  const resultado = new Map<ClaveJuego, Encuentro[]>()
  const { juegosDelLugar } = ctx
  const cabeceras = secciones(wikitexto)
  const etiquetas = leerEtiquetasZona(wikitexto, juegosDelLugar)
  const seccionEn = seguirSecciones(cabeceras, etiquetas, juegosDelLugar)
  const imagenes = imagenesZona && wikitexto.matchAll(/<!--[^]*?-->|\[\[\s*(?:Archivo|Imagen|File):\s*([^|[\]\r\n]+)(?=\||\]\])/gi)
  let imagen = imagenes?.next().value
  const primerasImagenes = new Map<number, string | null>()
  let metodo: MetodoEncuentro | null = null
  let momento: Momento | null = null
  let condicion: string | null = null
  let ignorar = false

  for (const plantilla of plantillas(wikitexto)) {
    // Distingue subsecciones homónimas por su posición en la página.
    while (imagen && imagen.index < plantilla.inicio) {
      const { zona, inicioSubseccion } = seccionEn(imagen.index)
      const archivo = imagen[1]?.trim()
      if (zona && archivo && inicioSubseccion !== undefined && !primerasImagenes.has(inicioSubseccion)
        && wikitexto.lastIndexOf("\n", imagen.index) >= inicioSubseccion) {
        primerasImagenes.set(inicioSubseccion, archivo)
      }
      imagen = imagenes?.next().value
    }
    const { juegos: juegosSeccion, zona, inicioSubseccion } = seccionEn(plantilla.inicio)
    const { nombre: llamada, posicionales } = plantilla
    if (imagenesZona && zona && inicioSubseccion !== undefined
      && llamada.startsWith(PREFIJO_ENTRADA) && !primerasImagenes.has(inicioSubseccion)) {
      primerasImagenes.set(inicioSubseccion, null)
    }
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
    const archivo = inicioSubseccion === undefined ? undefined : primerasImagenes.get(inicioSubseccion)
    if (archivo && imagenesZona && !imagenesZona.has(zona)) imagenesZona.set(zona, archivo)

    const [nivelCrudo = "", porcentajeCrudo = "", canaCruda = ""] = posicionales.slice(1 + columnas.length)
    const { nivel, texto: nivelTexto } = nivelDe(nivelCrudo)
    const { porcentaje, texto: porcentajeTexto } = porcentajeDe(porcentajeCrudo)
    const encuentro: Encuentro = {
      slug: resolverSlug(nombre, ctx), nombre, metodo, momento, cana: canaDe(canaCruda),
      nivel, nivelTexto, porcentaje, porcentajeTexto, condicion,
      ...(zona ? { zona } : {}),
    }
    for (const juego of juegosFila) {
      const filas = resultado.get(juego)
      if (filas) filas.push(encuentro)
      else resultado.set(juego, [encuentro])
    }
  }
  if (ctx.titulo === "Poké espacio") {
    leerPokeEspacios(wikitexto, cabeceras, seguirSecciones(cabeceras, etiquetas, juegosDelLugar), ctx, resultado)
  }
  return resultado
}
