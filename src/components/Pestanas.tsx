"use client"

import { useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react"
import s from "./Pestanas.module.css"

type Panel = { id: string; etiqueta: string; contenido: ReactNode }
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
  const activa = paneles.find(({ id }) => id === fragmento)?.id
    ?? paneles.find(({ id }) => id === elegida)?.id ?? paneles[0]?.id
  const posiciones = new Map(orden?.map((id, i) => [id, i]))
  const botones = orden ? [...paneles].sort((a, b) =>
    (posiciones.get(a.id) ?? orden.length) - (posiciones.get(b.id) ?? orden.length)) : paneles

  const idBoton = (id: string) => `${prefijo}-tab-${id}`
  const idPanel = (id: string) => `${prefijo}-panel-${id}`

  useLayoutEffect(() => {
    const tablist = lista.current
    if (!tablist) return

    const medir = () => {
      const boton = tablist.querySelector<HTMLButtonElement>('[aria-selected="true"]')
      if (!boton?.offsetWidth) return
      tablist.style.setProperty("--x", `${boton.offsetLeft}px`)
      tablist.style.setProperty("--w", `${boton.offsetWidth}px`)
      if (siempre) {
        const izquierda = boton.offsetLeft
        const derecha = izquierda + boton.offsetWidth - tablist.clientWidth
        tablist.scrollLeft = Math.min(izquierda, Math.max(derecha, tablist.scrollLeft))
      }
    }

    medir()
    window.addEventListener("resize", medir)
    return () => window.removeEventListener("resize", medir)
  }, [activa, siempre])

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
    const panel = botones[destinos[e.key]]
    if (!panel) return
    e.preventDefault()
    seleccionar(panel.id)
    document.getElementById(idBoton(panel.id))?.focus()
  }

  if (!paneles.length) return null

  return (
    <>
      <div ref={lista} className={siempre ? `${s.tabs} ${s.visibles}` : s.tabs} role="tablist">
        {botones.map(({ id, etiqueta }, i) => (
          <button type="button" key={id} id={idBoton(id)} role="tab"
            aria-selected={id === activa} aria-controls={idPanel(id)} tabIndex={id === activa ? 0 : -1}
            onClick={() => seleccionar(id)} onKeyDown={(e) => mover(e, i)}>
            {etiqueta}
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
