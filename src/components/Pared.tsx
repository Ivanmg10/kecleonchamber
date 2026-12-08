"use client"

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react"
import { juego as datosJuego, MAX_NACIONAL, type ClaveJuego } from "@/lib/juegos"
import { celdaEnLamina, laminaPared } from "@/lib/pared"
import s from "./Pared.module.css"

const PANTALLA_BAJA = "(max-height: 480px)" // como en Pared.module.css: ahí la pared no se muestra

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

/** La pared de la portada se pinta con la lámina de la generación y entra con un fundido cuando ha cargado. */
export default function Pared({ juego }: { juego: ClaveJuego }) {
  const gen = datosJuego(juego).gen
  const max = MAX_NACIONAL[gen]
  const lamina = laminaPared(gen)

  const visible = useRef<HTMLDivElement>(null)
  const [lista, setLista] = useState<string | null>(null)
  const celdas = useSyncExternalStore(alCambiarTamano, celdasQueCubren, () => CELDAS_EN_SERVIDOR)

  // Orden mezclado pero estable; la lista se repite las veces que haga falta para llenar la pantalla.
  const numeros = useMemo(
    () => Array.from({ length: max }, (_, i) => i + 1).sort((a, b) => ((a * 7919) % max) - ((b * 7919) % max)),
    [max],
  )
  const fichas = useMemo(
    () =>
      Array.from({ length: celdas }, (_, i) => {
        const { c, f } = celdaEnLamina(numeros[i % max])
        return <i key={i} style={{ "--c": c, "--f": f } as CSSProperties} />
      }),
    [celdas, numeros, max],
  )

  useEffect(() => {
    let vivo = true
    const baja = matchMedia(PANTALLA_BAJA)
    // En pantallas bajas no hay pared: la lámina se carga solo si la ventana crece (p. ej. al girar el móvil).
    const cargar = () => {
      if (baja.matches) return
      baja.removeEventListener("change", cargar)
      const img = new Image()
      img.src = lamina
      img.decode().then(() => { if (vivo) setLista(lamina) }, () => {}) // si falla, la pared no se muestra
    }
    baja.addEventListener("change", cargar)
    cargar()
    return () => {
      vivo = false
      baja.removeEventListener("change", cargar)
    }
  }, [lamina])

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
    <div className={`${s.camo} ${lista === lamina ? s.lista : ""}`} style={{ "--lamina": `url(${lamina})` } as CSSProperties} aria-hidden="true">
      <link rel="preload" as="image" href={lamina} media="(min-height: 481px)" />
      <div className={`${s.wall} ${s.ghost}`}>{fichas}</div>
      <div className={`${s.wall} ${s.seen}`} ref={visible}>
        {fichas}
      </div>
    </div>
  )
}
