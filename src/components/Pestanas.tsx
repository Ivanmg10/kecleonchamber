"use client"

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import s from "./Pestanas.module.css"

type Panel = { id: string; etiqueta: string; contenido: ReactNode }
type Props = { paneles: Panel[]; inicial: string; orden?: string[] }

export default function Pestanas({ paneles, inicial, orden }: Props) {
  const prefijo = useId()
  const lista = useRef<HTMLDivElement>(null)
  const [elegida, elegir] = useState(inicial)
  const activa = paneles.find(({ id }) => id === elegida)?.id ?? paneles[0]?.id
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
    }

    medir()
    window.addEventListener("resize", medir)
    return () => window.removeEventListener("resize", medir)
  }, [activa])

  function mover(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const n = botones.length
    const destinos: Record<string, number> = {
      ArrowLeft: (i + n - 1) % n, ArrowRight: (i + 1) % n, Home: 0, End: n - 1,
    }
    const panel = botones[destinos[e.key]]
    if (!panel) return
    e.preventDefault()
    elegir(panel.id)
    document.getElementById(idBoton(panel.id))?.focus()
  }

  if (!paneles.length) return null

  return (
    <>
      <div ref={lista} className={s.tabs} role="tablist">
        {botones.map(({ id, etiqueta }, i) => (
          <button type="button" key={id} id={idBoton(id)} role="tab"
            aria-selected={id === activa} aria-controls={idPanel(id)} tabIndex={id === activa ? 0 : -1}
            onClick={() => elegir(id)} onKeyDown={(e) => mover(e, i)}>
            {etiqueta}
          </button>
        ))}
      </div>
      {paneles.map(({ id, contenido }) => (
        <section key={id} id={idPanel(id)} className={id === activa ? `${s.block} ${s.on}` : s.block}
          role="tabpanel" aria-labelledby={idBoton(id)}>
          {contenido}
        </section>
      ))}
    </>
  )
}
