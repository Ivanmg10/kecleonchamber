"use client"

import { useRef, type ReactNode } from "react"
import s from "./VisorImagen.module.css"

type Props = {
  src: string
  nombre: string
  children: ReactNode
  className?: string
  etiqueta?: string
}

export default function VisorImagen({ src, nombre, children, className, etiqueta }: Props) {
  const visor = useRef<HTMLDialogElement>(null)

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
        onClick={({ target, currentTarget }) => {
          if (target === currentTarget) currentTarget.close()
        }}>
        <img src={src} alt={nombre} loading="lazy"
          onLoad={({ currentTarget: imagen }) => {
            imagen.style.setProperty("--proporcion", String(imagen.naturalWidth / imagen.naturalHeight))
          }} />
        <button type="button" className={s.cerrar} onClick={() => visor.current?.close()}>Cerrar</button>
      </dialog>
    </>
  )
}
