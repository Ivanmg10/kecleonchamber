"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import s from "./Obtencion.module.css"

export default function EnlaceLugar({ href, nombre, imagen, prefetch }: { href: string; nombre: string; imagen: string; prefetch?: boolean }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!visible) return

    function cerrarConEscape(evento: KeyboardEvent) {
      if (evento.key === "Escape") setVisible(false)
    }

    document.addEventListener("keydown", cerrarConEscape)
    return () => document.removeEventListener("keydown", cerrarConEscape)
  }, [visible])

  return (
    <span className={s.enlaceLugar}
      onPointerEnter={(evento) => {
        if (evento.pointerType === "mouse") setVisible(true)
      }}
      onPointerLeave={(evento) => {
        if (evento.pointerType === "mouse") setVisible(false)
      }}>
      <Link href={href}
        prefetch={prefetch}
        onFocus={(evento) => {
          if (evento.currentTarget.matches(":focus-visible")) setVisible(true)
        }}
        onBlur={() => setVisible(false)}>
        {nombre}
      </Link>
      <span className={s.previa} aria-hidden="true" hidden={!visible}>
        {visible && <img src={imagen} alt="" />}
      </span>
    </span>
  )
}
