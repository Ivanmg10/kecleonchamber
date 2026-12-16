"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import Icono from "./Icono"
import s from "./VisorImagen.module.css"

type Props = {
  src: string
  nombre: string
  children: ReactNode
  className?: string
  etiqueta?: string
  galeria?: { src: string; nombre: string }[]
}

export default function VisorImagen({ src, nombre, children, className, etiqueta, galeria }: Props) {
  const visor = useRef<HTMLDialogElement>(null)
  const anterior = useRef<HTMLButtonElement>(null)
  const siguiente = useRef<HTMLButtonElement>(null)
  const [indice, setIndice] = useState(0)
  const plantas = galeria && galeria.length > 1 ? galeria : null
  const actual = plantas?.[indice]

  const pasarFoco = useRef<HTMLButtonElement | null>(null)

  // Tras pintar el cambio: el otro botón ya está habilitado y puede recibir el foco.
  useEffect(() => {
    pasarFoco.current?.focus()
    pasarFoco.current = null
  }, [indice])

  function cambiarPlanta(paso: number) {
    const destino = indice + paso
    if (!plantas || destino < 0 || destino >= plantas.length) return
    // El botón con foco se deshabilita en el extremo: el foco pasa al otro.
    if (destino === 0 && document.activeElement === anterior.current) pasarFoco.current = siguiente.current
    if (destino === plantas.length - 1 && document.activeElement === siguiente.current) pasarFoco.current = anterior.current
    setIndice(destino)
  }

  return (
    <>
      <button type="button" className={className} aria-label={etiqueta} aria-haspopup="dialog"
        onClick={({ currentTarget }) => {
          currentTarget.focus({ preventScroll: true })
          visor.current?.showModal()
        }}>
        {children}
      </button>
      <dialog ref={visor} className={s.visor} aria-label={nombre}
        onClose={() => setIndice(0)}
        onKeyDown={(evento) => {
          if (!plantas || !evento.currentTarget.open) return
          if (evento.key !== "ArrowLeft" && evento.key !== "ArrowRight") return
          evento.preventDefault()
          cambiarPlanta(evento.key === "ArrowLeft" ? -1 : 1)
        }}
        onClick={({ target, currentTarget }) => {
          if (target === currentTarget) currentTarget.close()
        }}>
        <img key={indice} src={actual?.src ?? src} alt={actual ? `${nombre} — ${actual.nombre}` : nombre} loading="lazy"
          onLoad={({ currentTarget: imagen }) => {
            imagen.style.setProperty("--proporcion", String(imagen.naturalWidth / imagen.naturalHeight))
          }} />
        {plantas && actual && (
          <div className={s.plantas}>
            <button ref={anterior} type="button" aria-label="Planta anterior" disabled={indice === 0}
              onClick={() => cambiarPlanta(-1)}><Icono nombre="chevron" className={s.anterior} /></button>
            <span aria-live="polite">{actual.nombre} · {indice + 1} de {plantas.length}</span>
            <button ref={siguiente} type="button" aria-label="Planta siguiente" disabled={indice === plantas.length - 1}
              onClick={() => cambiarPlanta(1)}><Icono nombre="chevron" className={s.siguiente} /></button>
          </div>
        )}
        <button type="button" className={s.cerrar} onClick={() => visor.current?.close()}>Cerrar</button>
      </dialog>
    </>
  )
}
