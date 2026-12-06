import { enJuego, esMarca, grupoMt } from "@data/enJuego"
import type { Marca, Movimiento, MtJson, PokemonIndice } from "@data/tipos"
import type { ClaveJuego } from "./juegos"

export type FilaAprende = { slug: string; nacional: number; nombre: string; nivel?: number }
export type VistaAprenden = Marca | { nivel: FilaAprende[]; mt: FilaAprende[]; huevo: FilaAprende[]; tutor: FilaAprende[] }

export function aprendenEn(m: Movimiento, k: ClaveJuego, porSlug: Map<string, PokemonIndice>): VistaAprenden {
  const aprenden = enJuego(m.aprenden, k)
  if (esMarca(aprenden)) return aprenden

  function fila(slug: string): FilaAprende[] {
    const p = porSlug.get(slug)
    return p ? [{ slug, nacional: p.nacional, nombre: p.nombre }] : []
  }

  const porNacional = (a: FilaAprende, b: FilaAprende) => a.nacional - b.nacional
  return {
    nivel: aprenden.nivel
      .flatMap(([slug, nivel]) => fila(slug).map((p) => ({ ...p, nivel })))
      .sort((a, b) => a.nivel - b.nivel || porNacional(a, b)),
    mt: aprenden.mt.flatMap(fila).sort(porNacional),
    huevo: aprenden.huevo.flatMap(fila).sort(porNacional),
    tutor: aprenden.tutor.flatMap(fila).sort(porNacional),
  }
}

export function numeroMt(slug: string, k: ClaveJuego, mt: MtJson): string | null {
  const grupo = grupoMt(k)
  return grupo ? mt[grupo].find(([, movimiento]) => movimiento === slug)?.[0] ?? null : null
}

export function ppMax(pp: number, gen: number): number {
  return gen <= 2 ? pp + 3 * Math.min(7, Math.floor(pp / 5)) : Math.floor((pp * 8) / 5)
}

export function efectoEn(efecto: Movimiento["efecto"], gen: number): string | null {
  const tramos = efecto.filter(({ desde, hasta }) => desde <= gen && (hasta === null || gen <= hasta))
  return tramos.length ? tramos.map(({ texto }) => texto).join(" ") : null
}
