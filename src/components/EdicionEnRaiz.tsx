"use client"

import { useLayoutEffect } from "react"
import type { ClaveJuego } from "@/lib/juegos"

/** Actualiza `<html data-ed>` antes de capturar la nueva vista. El script de inicio cubre la primera carga. */
export default function EdicionEnRaiz({ juego }: { juego: ClaveJuego }) {
  useLayoutEffect(() => {
    document.documentElement.dataset.ed = juego
  }, [juego])
  return null
}
