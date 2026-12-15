"use client"

import { useId, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react"
import { useTramo } from "./useTramo"
import s from "./Pestanas.module.css"

type Panel = { id: string; etiqueta: string; contenido: ReactNode; cuenta?: string; desactivada?: boolean }
type Props = { paneles: Panel[]; inicial: string; orden?: string[]; siempre?: boolean }

const sinFragmento = () => ""
const fragmentoActual = () => window.location.hash.slice(1)

function suscribirFragmento(avisar: () => void) {
  window.addEventListener("hashchange", avisar)
  return () => window.removeEventListener("hashchange", avisar)
}

const sinSuscripcion = () => () => {}

export default function Pestanas({ paneles, inicial, orden, siempre }: Props) {
  const prefijo = useId()
  const lista = useRef<HTMLDivElement>(null)
  const [elegida, elegir] = useState(inicial)
  const fragmento = useSyncExternalStore(
    siempre ? suscribirFragmento : sinSuscripcion, siempre ? fragmentoActual : sinFragmento, sinFragmento,
  )
  const habilitadas = paneles.filter(({ desactivada }) => !desactivada)
  const activa = habilitadas.find(({ id }) => id === fragmento)?.id
    ?? habilitadas.find(({ id }) => id === elegida)?.id ?? habilitadas[0]?.id
  const posiciones = new Map(orden?.map((id, i) => [id, i]))
  const botones = orden ? [...paneles].sort((a, b) =>
    (posiciones.get(a.id) ?? orden.length) - (posiciones.get(b.id) ?? orden.length)) : paneles

  const idBoton = (id: string) => `${prefijo}-tab-${id}`
  const idPanel = (id: string) => `${prefijo}-panel-${id}`

  useTramo(lista, !!siempre)

  function seleccionar(id: string) {
    if (siempre) {
      window.history.replaceState(window.history.state, "", `#${id}`)
      window.dispatchEvent(new Event("hashchange"))
    } else elegir(id)
  }

  function mover(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const n = botones.length
    const destinos: Record<string, number> = {
      ArrowLeft: (i + n - 1) % n, ArrowRight: (i + 1) % n, Home: 0, End: n - 1,
    }
    let destino = destinos[e.key]
    if (typeof destino !== "number") return
    const paso = e.key === "ArrowLeft" || e.key === "End" ? -1 : 1
    for (let recorridas = 0; recorridas < n; recorridas++) {
      const panel = botones[destino]
      if (!panel.desactivada) {
        e.preventDefault()
        seleccionar(panel.id)
        document.getElementById(idBoton(panel.id))?.focus()
        return
      }
      destino = (destino + paso + n) % n
    }
  }

  if (!paneles.length) return null

  return (
    <>
      <div ref={lista} className={`${s.tabs} tramo${siempre ? ` ${s.visibles}` : ""}`} role="tablist">
        {botones.map(({ id, etiqueta, cuenta, desactivada }, i) => (
          <button type="button" key={id} id={idBoton(id)} role="tab"
            aria-selected={id === activa} aria-controls={idPanel(id)} tabIndex={id === activa ? 0 : -1}
            aria-disabled={desactivada || undefined}
            onClick={() => { if (!desactivada) seleccionar(id) }} onKeyDown={(e) => mover(e, i)}>
            {etiqueta}
            {cuenta && <span className={s.cuenta}>{cuenta}</span>}
          </button>
        ))}
      </div>
      {paneles.map(({ id, contenido }) => (
        <section key={id} id={idPanel(id)} className={id === activa ? `${s.block} ${s.on}` : s.block}
          hidden={siempre && id !== activa}
          role="tabpanel" aria-labelledby={idBoton(id)}>
          {contenido}
        </section>
      ))}
    </>
  )
}
