"use client"

import { useId, useState, type KeyboardEvent, type ReactNode } from "react"
import s from "./Pestanas.module.css"

type Panel = { id: string; etiqueta: string; contenido: ReactNode }

export default function Pestanas({ paneles, inicial }: { paneles: Panel[]; inicial: string }) {
  const prefijo = useId()
  const [elegida, elegir] = useState(inicial)
  const activa = paneles.find(({ id }) => id === elegida)?.id ?? paneles[0]?.id

  const idBoton = (id: string) => `${prefijo}-tab-${id}`
  const idPanel = (id: string) => `${prefijo}-panel-${id}`

  function mover(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const n = paneles.length
    const destinos: Record<string, number> = {
      ArrowLeft: (i + n - 1) % n, ArrowRight: (i + 1) % n, Home: 0, End: n - 1,
    }
    const panel = paneles[destinos[e.key]]
    if (!panel) return
    e.preventDefault()
    elegir(panel.id)
    document.getElementById(idBoton(panel.id))?.focus()
  }

  if (!paneles.length) return null

  return (
    <>
      <div className={s.tabs} role="tablist">
        {paneles.map(({ id, etiqueta }, i) => (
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
