"use client"

import { useEffect, useRef } from "react"
import type { ClaveJuego } from "@/lib/juegos"

export default function CentrarActual({ actual, juego }: { actual: string; juego: ClaveJuego }) {
  const punto = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const subirVentana = () => {
      if (!window.location.hash) window.scrollTo(0, 0)
    }
    subirVentana()
    window.addEventListener("beforeunload", subirVentana)

    const lista = punto.current?.parentElement
    const enlace = lista?.querySelector('[aria-current="page"]')
    if (lista && enlace?.getClientRects().length) {
      const fila = enlace.getBoundingClientRect()
      const inicio = lista.getBoundingClientRect().top + lista.clientTop
      lista.scrollTop += fila.top - inicio + (fila.height - lista.clientHeight) / 2
    }

    return () => window.removeEventListener("beforeunload", subirVentana)
  }, [actual, juego])

  return <span ref={punto} hidden />
}
