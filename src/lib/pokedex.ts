import { enJuego, esMarca } from "@data/enJuego"
import type { DatosGen, Marca, Obtencion, Pokemon, Stats, Tipo } from "@data/tipos"
import { textoVia } from "./buscar"
import { fichaPokemon, indicePorSlug, lugaresPorSlug, pokedexConFormas, slugDeLugar } from "./datos"
import { juego, nombreJuego, type ClaveJuego } from "./juegos"
import { lugarDeObtencion } from "./lugar"
import { METODOS, nombreGrupoHuevo } from "./nombres"
import { evolucionEn } from "./pokemon"
import { limpiarTexto } from "./texto"

export type LugarPanel = { nombre: string; href: string | null; imagen: string | null }
/** `texto` es la línea completa (para la hoja plegada); si hay `lugares`, el panel los pinta enlazados tras `metodo` y antes de `nivel`. */
export type ViaPanel = { texto: string; condicion: string | null; metodo?: string; lugares?: LugarPanel[]; nivel?: string | null }
export type EtapaEvo = { nacional: number; nombre: string; condicion: string | null }[]
export type EntradaPokedex = {
  slug: string
  nacional: number
  regional: number | null
  nombre: string
  categoria: string
  tipos: Tipo[]
  sprite: string
  ausente: boolean
  obtencion: ViaPanel[]
  stats: Stats | null
  atributos: { dt: string; dd: string }[]
  evolucion: EtapaEvo[] | null
}

const decimal = new Intl.NumberFormat("es", { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const porcentaje = new Intl.NumberFormat("es")

export function atributosPokemon(ficha: Pokemon, datos: DatosGen | undefined) {
  const lista = []
  if (datos?.habilidades?.length) {
    lista.push({ dt: "Habilidades", dd: datos.habilidades
      .map(({ nombre, oculta }) => oculta ? `${nombre} (oculta)` : nombre).join(" · ") })
  }
  if (datos?.gruposHuevo?.length) {
    lista.push({ dt: "Grupos huevo", dd: datos.gruposHuevo.map(nombreGrupoHuevo).join(" · ") })
  }
  if (ficha.sexo !== undefined) {
    lista.push({ dt: "Sexo", dd: ficha.sexo === null
      ? "Sin sexo" : `${porcentaje.format(ficha.sexo.macho)} % ♂ / ${porcentaje.format(ficha.sexo.hembra)} % ♀` })
  }
  const medidas = []
  if (ficha.altura != null) medidas.push(`${decimal.format(ficha.altura)} m`)
  if (ficha.peso != null) medidas.push(`${decimal.format(ficha.peso)} kg`)
  if (medidas.length) lista.push({ dt: "Tamaño", dd: medidas.join(" · ") })
  return lista
}

function viasPanel(dato: Obtencion | Marca | null, k: ClaveJuego): ViaPanel[] {
  if (!dato || esMarca(dato)) {
    const texto = dato?.estado === "no_disponible" ? `No está en ${nombreJuego(k)}`
      : dato?.estado === "sin_estructurar" ? limpiarTexto(dato.texto)[0] : "Sin datos en origen"
    return [{ texto, condicion: null }]
  }
  const indice = lugaresPorSlug()
  return dato.vias.map(via => ({
    texto: textoVia(via, k),
    condicion: via.lugares.length || via.nivel ? via.condicion : null,
    ...(via.lugares.length ? {
      metodo: METODOS[via.metodo],
      lugares: via.lugares.map(lugar => lugarDeObtencion(lugar, k, slugDeLugar, indice)),
      nivel: via.nivel,
    } : {}),
  }))
}

export function entradasPokedex(k: ClaveJuego): EntradaPokedex[] {
  const indice = indicePorSlug()
  const { gen } = juego(k)
  return pokedexConFormas(k).map(({ slug, especie, nacional, nombre, tipos }) => {
    const ficha = fichaPokemon(slug)
    const forma = indice.get(slug)
    if (!ficha || !forma) throw new Error(`Falta la ficha de ${slug}`)
    const dato = ficha.porGen[gen]
    const datos = dato && !esMarca(dato) ? dato : undefined
    const obtencion = ficha.obtencion && enJuego(ficha.obtencion, k)
    const vista = evolucionEn(ficha.evolucion, k, indice)
    return {
      slug, nacional, nombre, tipos, categoria: ficha.categoria, sprite: forma.sprite,
      regional: indice.get(especie)?.regional[k] ?? null,
      ausente: !!obtencion && esMarca(obtencion) && obtencion.estado === "no_disponible",
      obtencion: viasPanel(obtencion, k),
      stats: datos?.stats && !esMarca(datos.stats) ? datos.stats : null,
      atributos: atributosPokemon(ficha, datos),
      evolucion: vista?.etapas.map(etapa => etapa.map(t => ({
        nacional: t.nacional, nombre: t.nombre, condicion: t.condicion?.texto ?? null,
      }))) ?? null,
    }
  })
}
