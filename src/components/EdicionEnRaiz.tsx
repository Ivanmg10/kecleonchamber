"use client"

import { useEffect } from "react"
import type { ClaveJuego } from "@/lib/juegos"

/** Lleva la edición a `<html data-ed>` al navegar entre juegos; la primera carga la pone el script de inicio. */
export default function EdicionEnRaiz({ juego }: { juego: ClaveJuego }) {
  useEffect(() => {
    document.documentElement.dataset.ed = juego
  }, [juego])
  return null
}
