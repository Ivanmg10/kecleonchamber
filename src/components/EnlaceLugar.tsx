"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { esperaHover, marcarCierreHover } from "@/lib/esperaHover"
import s from "./Obtencion.module.css"

export default function EnlaceLugar({ href, nombre, imagen, prefetch }: { href: string; nombre: string; imagen: string; prefetch?: boolean }) {
  const [visible, setVisible] = useState(false)
  const [montada, setMontada] = useState(false)
  const espera = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  function cancelarEspera() {
    clearTimeout(espera.current)
  }

  function cerrar() {
    cancelarEspera()
    if (visible) {
      marcarCierreHover()
      setVisible(false)
    }
  }

  useEffect(() => cancelarEspera, [])

  useEffect(() => {
    if (!visible) return

    function cerrarConEscape(evento: KeyboardEvent) {
      if (evento.key === "Escape") {
        marcarCierreHover()
        setVisible(false)
      }
    }

    document.addEventListener("keydown", cerrarConEscape)
    return () => document.removeEventListener("keydown", cerrarConEscape)
  }, [visible])

  return (
    <span className={s.enlaceLugar}
      onPointerEnter={(evento) => {
        if (evento.pointerType !== "mouse" || visible) return
        setMontada(true)
        espera.current = setTimeout(() => setVisible(true), esperaHover())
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
      <span className={s.previa} aria-hidden="true" data-abierta={visible || undefined}>
        {montada && <img src={imagen} alt="" />}
      </span>
    </span>
  )
}
