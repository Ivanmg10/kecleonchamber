"use client"

import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react"
import { useTramo } from "./useTramo"
import s from "./Pestanas.module.css"

type Panel = { id: string; etiqueta: string; contenido: ReactNode; cuenta?: string; desactivada?: boolean }
type Props = {
  paneles: Panel[]
  inicial: string
  orden?: string[]
  siempre?: boolean
  etiqueta?: string
  recordar?: string
  fija?: boolean
}

const sinFragmento = () => ""
const fragmentoActual = () => window.location.hash.slice(1)

function suscribirFragmento(avisar: () => void) {
  window.addEventListener("hashchange", avisar)
  return () => window.removeEventListener("hashchange", avisar)
}

const sinSuscripcion = () => () => {}

const cambioPestana = "kc:cambio-pestana"

function suscribirPreferencia(avisar: () => void) {
  window.addEventListener("storage", avisar)
  window.addEventListener(cambioPestana, avisar)
  return () => {
    window.removeEventListener("storage", avisar)
    window.removeEventListener(cambioPestana, avisar)
  }
}

function leerPreferencia(clave: string) {
  try {
    return localStorage.getItem(clave) ?? ""
  } catch {
    return null
  }
}

export default function Pestanas({ paneles, inicial, orden, siempre, etiqueta, recordar, fija }: Props) {
  const prefijo = useId()
  const lista = useRef<HTMLDivElement>(null)
  const [elegida, elegir] = useState(inicial)
  const [fallo, marcarFallo] = useState(false)
  const clave = fallo ? undefined : recordar
  const guardada = useSyncExternalStore(
    clave ? suscribirPreferencia : sinSuscripcion, () => clave ? leerPreferencia(clave) : null, sinFragmento,
  )
  const usarHash = siempre && guardada === null
  const fragmento = useSyncExternalStore(
    usarHash ? suscribirFragmento : sinSuscripcion, usarHash ? fragmentoActual : sinFragmento, sinFragmento,
  )
  const preferida = guardada ?? fragmento
  const habilitadas = paneles.filter(({ desactivada }) => !desactivada)
  const activa = habilitadas.find(({ id }) => id === preferida)?.id
    ?? habilitadas.find(({ id }) => id === elegida)?.id ?? habilitadas[0]?.id
  const posiciones = new Map(orden?.map((id, i) => [id, i]))
  const botones = orden ? [...paneles].sort((a, b) =>
    (posiciones.get(a.id) ?? orden.length) - (posiciones.get(b.id) ?? orden.length)) : paneles

  const idBoton = (id: string) => `${prefijo}-tab-${id}`
  const idPanel = (id: string) => `${prefijo}-panel-${id}`

  useTramo(lista, !!siempre)

  // En compañero la fila puede montarse oculta dentro de otra pestaña.
  const [, medirAlMostrar] = useState(false)
  useEffect(() => {
    const fila = lista.current
    if (!fija || !fila || fila.dataset.listo !== undefined) return
    const observador = new ResizeObserver(() => {
      if (!fila.offsetWidth) return
      observador.disconnect()
      medirAlMostrar(true)
    })
    observador.observe(fila)
    return () => observador.disconnect()
  }, [fija])

  function seleccionar(id: string) {
    if (fija && id !== activa) {
      window.requestAnimationFrame(() => {
        const fila = lista.current?.getBoundingClientRect()
        const alto = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--barra-alto")) || 0
        if (!fila || fila.top > alto + 1) return
        const panel = document.getElementById(idPanel(id))
        if (!panel || panel.hidden) return
        const inicio = panel.getBoundingClientRect().top
        if (inicio >= fila.bottom) return
        // En compañero, al subir reaparece la barra aunque su altura visible sea ahora cero.
        const destinoBarra = alto || document.querySelector<HTMLElement>("header[data-oculta]")?.offsetHeight || 0
        window.scrollTo({
          top: window.scrollY + inicio - fila.height - destinoBarra,
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        })
      })
    }
    if (clave && guardada !== null) {
      try {
        localStorage.setItem(clave, id)
        window.dispatchEvent(new Event(cambioPestana))
        return
      } catch {
        marcarFallo(true)
      }
    }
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
      <div ref={lista} role="tablist" aria-label={etiqueta}
        className={`${s.tabs} tramo${siempre ? ` ${s.visibles}` : ""}${fija ? ` ${s.fija}` : ""}`}>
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
