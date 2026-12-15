"use client"

import { useEffect, useId, useRef, useState } from "react"
import { esperaHover, marcarCierreHover } from "@/lib/esperaHover"
import s from "./Encuentros.module.css"

export default function FotoZona({ nombre, src }: { nombre: string; src: string }) {
  const id = useId()
  const contenedor = useRef<HTMLSpanElement>(null)
  const [modo, setModo] = useState<"raton" | "foco" | "fijo" | null>(null)
  const visible = modo !== null
  const [montada, setMontada] = useState(false)
  const estabaVisible = useRef(false)
  const espera = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  function cancelarEspera() {
    clearTimeout(espera.current)
  }

  useEffect(() => cancelarEspera, [])

  useEffect(() => {
    if (estabaVisible.current && !visible) marcarCierreHover()
    estabaVisible.current = visible
    if (!visible) return
    function cerrarFuera(evento: PointerEvent) {
      if (!contenedor.current?.contains(evento.target as Node)) setModo(null)
    }
    function cerrarConEscape(evento: KeyboardEvent) {
      if (evento.key === "Escape") setModo(null)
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
        espera.current = setTimeout(() => setModo(actual => actual ?? "raton"), esperaHover())
      }}
      onPointerLeave={(evento) => {
        if (evento.pointerType !== "mouse") return
        cancelarEspera()
        setModo(actual => actual === "raton" ? null : actual)
      }}>
      <button type="button" className={s.nombreConFoto} aria-controls={id} aria-expanded={visible}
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
      <span id={id} className={s.popFoto} data-abierta={visible || undefined}>
        {montada && <img src={src} alt={`Foto de ${nombre}`} />}
      </span>
    </span>
  )
}
