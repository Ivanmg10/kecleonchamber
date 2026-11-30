"use client"

import { useEffect, useRef } from "react"
import { juego as datosJuego, MAX_NACIONAL, type ClaveJuego } from "@/lib/juegos"
import { iconoMenu } from "@/lib/sprites"
import s from "./Pared.module.css"

/** La pared de la portada: los Pokémon de la generación, camuflados; el puntero los descubre. */
export default function Pared({ juego }: { juego: ClaveJuego }) {
  const visible = useRef<HTMLDivElement>(null)
  const max = MAX_NACIONAL[datosJuego(juego).gen]

  // Orden mezclado pero estable, y repetido dos veces para llenar la pared.
  const numeros = Array.from({ length: max }, (_, i) => i + 1).sort((a, b) => ((a * 7919) % max) - ((b * 7919) % max))
  const fichas = numeros.concat(numeros).map((n, i) => (
    <img key={i} src={iconoMenu(n, juego)} alt="" width={64} height={64} loading="lazy" decoding="async" />
  ))

  useEffect(() => {
    const capa = visible.current
    if (!capa) return
    const alMover = (e: PointerEvent) => {
      capa.style.setProperty("--x", `${e.clientX + 36}px`)
      capa.style.setProperty("--y", `${e.clientY + 36}px`)
    }
    addEventListener("pointermove", alMover, { passive: true })
    return () => removeEventListener("pointermove", alMover)
  }, [])

  return (
    <div className={s.camo} aria-hidden="true">
      <div className={`${s.wall} ${s.ghost}`}>{fichas}</div>
      <div className={`${s.wall} ${s.seen}`} ref={visible}>
        {fichas}
      </div>
    </div>
  )
}
