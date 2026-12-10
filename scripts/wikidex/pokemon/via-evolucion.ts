import { enJuego, esMarca } from "../../../data/enJuego"
import { JUEGOS } from "../../../data/juegos"
import type { ClaveGen, ClaveJuego, Condicion, Obtencion, Pokemon, Via } from "../../../data/tipos"
import { compactarPorJuego, normalizar } from "../comun"

const SIN_DIA_NOCHE: readonly ClaveJuego[] = ["rojofuego", "verdehoja", "colosseum", "xd"]
const HGSS: readonly ClaveJuego[] = ["heartgold", "soulsilver"]

function imposible(juego: ClaveJuego, condicion: Condicion): boolean {
  const texto = normalizar(condicion.texto)
  return (HGSS.includes(juego) && /\b(?:roca musgo|roca hielo|campo magnetico)\b/.test(texto))
    || (SIN_DIA_NOCHE.includes(juego) && (!!condicion.momento || /\bde (?:dia|noche)\b/.test(texto)))
    || ((HGSS.includes(juego) || SIN_DIA_NOCHE.includes(juego)) && /\bbelleza\b/.test(texto) && !/\bintercambio\b/.test(texto))
}

type Especie = Pick<Pokemon, "slug" | "evolucion" | "obtencion">
type Padre = Pick<Pokemon, "nombre" | "generacion">

export function conViaEvolucion(especie: Especie, padre: Padre | undefined): Especie["obtencion"] {
  const { obtencion } = especie
  const condiciones = especie.evolucion.flat().find(({ slug }) => slug === especie.slug)?.condicion
  if (!obtencion || !padre || !condiciones) return obtencion

  let cambio = false
  const entradas = JUEGOS.map(({ clave, gen }) => {
    const entrada = enJuego(obtencion, clave)
    const condicion = condiciones[String(gen) as ClaveGen]
    if (clave === "battle-revolution" || gen < padre.generacion || esMarca(condicion) || !condicion.texto.trim()
      || imposible(clave, condicion) || (esMarca(entrada) ? entrada.estado !== "sin_datos_en_origen" : entrada.vias.some((v) => v.metodo === "evolucion"))) {
      return [clave, entrada] as const
    }

    const { texto } = condicion
    const via: Via = {
      metodo: "evolucion", lugares: [], nivel: /\bNivel (\d+)\b/i.exec(texto)?.[1] ?? null, condicion: null,
      texto: `Evolucionar: a ${padre.nombre} (${texto.charAt(0).toLowerCase()}${texto.slice(1)})`,
    }
    const valor: Obtencion = esMarca(entrada) ? { vias: [via], texto: via.texto } : { ...entrada, vias: [via, ...entrada.vias] }
    cambio = true
    return [clave, valor] as const
  })
  return cambio ? compactarPorJuego<Obtencion>(entradas, (v) => !esMarca(v)) : obtencion
}
