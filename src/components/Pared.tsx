"use client"

import { useEffect, useMemo, useRef, useSyncExternalStore } from "react"
import { juego as datosJuego, MAX_NACIONAL, type ClaveJuego } from "@/lib/juegos"
import { iconoMenu } from "@/lib/sprites"
import s from "./Pared.module.css"

// Celdas que cubren la ventana: la pared mide la ventana más 72 px (inset -36px) y cada celda 72 px (56 a ≤ 760 px, como en el CSS).
function celdasQueCubren() {
  const celda = innerWidth <= 760 ? 56 : 72
  return Math.ceil((innerWidth + 72) / celda) * Math.ceil((innerHeight + 72) / celda)
}
function alCambiarTamano(aviso: () => void) {
  addEventListener("resize", aviso)
  return () => removeEventListener("resize", aviso)
}
const CELDAS_EN_SERVIDOR = 800 // sin ventana que medir; el cliente corrige al montar

/** La pared de la portada: los Pokémon de la generación, camuflados; el puntero los descubre. */
export default function Pared({ juego }: { juego: ClaveJuego }) {
  const visible = useRef<HTMLDivElement>(null)
  const max = MAX_NACIONAL[datosJuego(juego).gen]
  const celdas = useSyncExternalStore(alCambiarTamano, celdasQueCubren, () => CELDAS_EN_SERVIDOR)

  // Orden mezclado pero estable; la lista se repite las veces que haga falta para llenar la pantalla.
  const numeros = useMemo(
    () => Array.from({ length: max }, (_, i) => i + 1).sort((a, b) => ((a * 7919) % max) - ((b * 7919) % max)),
    [max],
  )
  const fichas = useMemo(
    () =>
      Array.from({ length: celdas }, (_, i) => (
        <img key={i} src={iconoMenu(numeros[i % max], juego)} alt="" width={64} height={64} loading="lazy" decoding="async" />
      )),
    [celdas, numeros, max, juego],
  )

  useEffect(() => {
    const capa = visible.current
    if (!capa) return
    const poner = (x: number, y: number) => {
      capa.style.setProperty("--x", `${x}px`)
      capa.style.setProperty("--y", `${y}px`)
    }
    // Sobre la barra superior o fuera de la ventana no se descubre nada.
    const apagar = () => poner(-999, -999)
    const alMover = (e: PointerEvent) =>
      e.target instanceof Element && e.target.closest("header") ? apagar() : poner(e.clientX + 36, e.clientY + 36)
    addEventListener("pointermove", alMover, { passive: true })
    document.documentElement.addEventListener("pointerleave", apagar)
    return () => {
      removeEventListener("pointermove", alMover)
      document.documentElement.removeEventListener("pointerleave", apagar)
    }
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
