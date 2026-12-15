"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { ESPERA_HOVER } from "@/lib/esperaHover"
import { useColocarPrevia } from "./useColocarPrevia"
import c from "./CabeceraRegistro.module.css"
import s from "./Obtencion.module.css"

export default function EnlaceLugar({ href, nombre, imagen, prefetch }: { href: string; nombre: string; imagen: string; prefetch?: boolean }) {
  const ancla = useRef<HTMLSpanElement>(null)
  const tarjeta = useRef<HTMLSpanElement>(null)
  const [visible, setVisible] = useState(false)
  const [montada, setMontada] = useState(false)
  const espera = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useColocarPrevia(ancla, tarjeta, visible)

  function cancelarEspera() {
    clearTimeout(espera.current)
  }

  function cerrar() {
    cancelarEspera()
    if (visible) setVisible(false)
  }

  useEffect(() => cancelarEspera, [])

  useEffect(() => {
    if (!visible) return

    function cerrarConEscape(evento: KeyboardEvent) {
      if (evento.key === "Escape") setVisible(false)
    }

    document.addEventListener("keydown", cerrarConEscape)
    return () => document.removeEventListener("keydown", cerrarConEscape)
  }, [visible])

  return (
    <span ref={ancla} className={s.enlaceLugar}
      onPointerEnter={(evento) => {
        if (evento.pointerType !== "mouse" || visible) return
        setMontada(true)
        espera.current = setTimeout(() => setVisible(true), ESPERA_HOVER)
      }}
      onPointerLeave={(evento) => {
        if (evento.pointerType === "mouse") cerrar()
      }}>
      <Link href={href}
        prefetch={prefetch}
        onFocus={(evento) => {
          if (!evento.currentTarget.matches(":focus-visible")) return
          cancelarEspera()
          setMontada(true)
          setVisible(true)
        }}
        onBlur={cerrar}>
        {nombre}
      </Link>
      <span ref={tarjeta} className={`${c.dex} ${s.previa}`} aria-hidden="true" data-abierta={visible || undefined}>
        {montada && <img src={imagen} alt="" />}
      </span>
    </span>
  )
}
