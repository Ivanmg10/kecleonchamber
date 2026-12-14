"use client"

import Link from "next/link"
import { useEffect, useId, useRef, useState } from "react"
import EnlaceLugar from "@/components/EnlaceLugar"
import type { LugarFila } from "@/lib/listaObjetos"
import s from "./page.module.css"

export function LugarEnlazado({ nombre, href, imagen }: LugarFila) {
  if (href && imagen) return <EnlaceLugar href={href} nombre={nombre} imagen={imagen} />
  if (href) return <Link href={href}>{nombre}</Link>
  return <span>{nombre}</span>
}

export default function MasLugares({ lugares }: { lugares: LugarFila[] }) {
  const id = useId()
  const contenedor = useRef<HTMLSpanElement>(null)
  const boton = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const enfocarPanel = useRef(false)
  const [modo, setModo] = useState<"raton" | "foco" | "fijo" | null>(null)
  const visible = modo !== null

  useEffect(() => {
    if (modo === "fijo" && enfocarPanel.current) {
      enfocarPanel.current = false
      panel.current?.querySelector("a")?.focus()
    }
  }, [modo])

  useEffect(() => {
    if (!visible) return

    function cerrarFuera(evento: PointerEvent) {
      if (!contenedor.current?.contains(evento.target as Node)) setModo(null)
    }
    function cerrarConEscape(evento: KeyboardEvent) {
      if (evento.key !== "Escape") return
      if (panel.current?.contains(document.activeElement)) boton.current?.focus()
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
    <span ref={contenedor} className={s.mas}
      onPointerEnter={(evento) => {
        if (evento.pointerType === "mouse") setModo((actual) => actual ?? "raton")
      }}
      onPointerLeave={(evento) => {
        if (evento.pointerType === "mouse") setModo((actual) => actual === "raton" ? null : actual)
      }}
      onBlur={(evento) => {
        if (!evento.currentTarget.contains(evento.relatedTarget)) setModo(null)
      }}>
      <button ref={boton} type="button" className={s.masBoton} aria-expanded={visible} aria-controls={id}
        aria-label={`${lugares.length} lugares más`}
        onClick={(evento) => {
          enfocarPanel.current = modo !== "fijo" && evento.detail === 0
          setModo(modo === "fijo" ? null : "fijo")
        }}>
        +{lugares.length}
      </button>
      <div ref={panel} id={id} className={s.panel} role="group" aria-label="Más lugares" hidden={!visible}
        onFocus={() => setModo((actual) => actual === "raton" ? "foco" : actual)}>
        <ul>{lugares.map((lugar, i) => (
          <li key={i}><LugarEnlazado {...lugar} /></li>
        ))}</ul>
      </div>
    </span>
  )
}
