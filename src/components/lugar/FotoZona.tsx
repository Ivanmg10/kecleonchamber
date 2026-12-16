"use client"

import { useEffect, useId, useRef, useState } from "react"
import { ESPERA_HOVER } from "@/lib/esperaHover"
import { useColocarPrevia } from "../useColocarPrevia"
import c from "../CabeceraRegistro.module.css"
import s from "./Encuentros.module.css"

export default function FotoZona({ nombre, src }: { nombre: string; src: string }) {
  const id = useId()
  const contenedor = useRef<HTMLSpanElement>(null)
  const boton = useRef<HTMLButtonElement>(null)
  const tarjeta = useRef<HTMLSpanElement>(null)
  const [modo, setModo] = useState<"raton" | "foco" | "fijo" | null>(null)
  const visible = modo !== null
  const [montada, setMontada] = useState(false)
  const espera = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useColocarPrevia(contenedor, tarjeta, visible)

  function cancelarEspera() {
    clearTimeout(espera.current)
  }

  useEffect(() => cancelarEspera, [])

  useEffect(() => {
    if (!visible) return
    function cerrarFuera(evento: PointerEvent) {
      if (!contenedor.current?.contains(evento.target as Node)) setModo(null)
    }
    function cerrarConEscape(evento: KeyboardEvent) {
      if (evento.key !== "Escape") return
      if (contenedor.current?.contains(document.activeElement)) boton.current?.focus()
      setModo(null)
    }
    document.addEventListener("pointerdown", cerrarFuera)
    document.addEventListener("keydown", cerrarConEscape)
    return () => {
      document.removeEventListener("pointerdown", cerrarFuera)
      document.removeEventListener("keydown", cerrarConEscape)
    }
  }, [visible])

  return (
    <span ref={contenedor} className={s.fotoZona}
      onPointerEnter={(evento) => {
        if (evento.pointerType !== "mouse" || visible) return
        setMontada(true)
        espera.current = setTimeout(() => setModo(actual => actual ?? "raton"), ESPERA_HOVER)
      }}
      onPointerLeave={(evento) => {
        if (evento.pointerType !== "mouse") return
        cancelarEspera()
        setModo(actual => actual === "raton" ? null : actual)
      }}>
      <button ref={boton} type="button" className={s.nombreConFoto} aria-controls={id} aria-expanded={visible}
        onFocus={(evento) => {
          if (!evento.currentTarget.matches(":focus-visible")) return
          cancelarEspera()
          setMontada(true)
          setModo(actual => actual === "fijo" ? actual : "foco")
        }}
        onBlur={() => setModo(actual => actual === "foco" ? null : actual)}
        onClick={(evento) => {
          cancelarEspera()
          setMontada(true)
          const teclado = evento.detail === 0
          setModo(actual => actual === "fijo" || (teclado && actual === "foco") ? null : "fijo")
        }}>
        {nombre}
      </button>
      <span ref={tarjeta} id={id} className={`${c.dex} ${s.popFoto}`} data-abierta={visible || undefined}>
        {montada && <img src={src} alt={`Foto de ${nombre}`} />}
      </span>
    </span>
  )
}
