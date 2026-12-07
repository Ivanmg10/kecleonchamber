"use client"

import { useEffect, useRef } from "react"
import type { ClaveJuego } from "@/lib/juegos"

export default function CentrarActual({ actual, juego }: { actual: string; juego: ClaveJuego }) {
  const punto = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const enlace = punto.current?.parentElement?.querySelector('[aria-current="page"]')
    if (enlace?.getClientRects().length) {
      const opciones = { block: "center", container: "nearest" } as const
      enlace.scrollIntoView(opciones)
    }
  }, [actual, juego])

  return <span ref={punto} hidden />
}
