"use client"

import { useCallback, useEffect, useRef, useState } from "react"

/** Abre y cierra un desplegable. Se cierra con Esc, con un clic fuera de `caja` y con `cerrar()`; si el foco estaba en el panel `idPanel`, vuelve al botón. */
export function useDesplegable(idPanel: string) {
  const [abierto, setAbierto] = useState(false)
  const caja = useRef<HTMLDivElement>(null)
  const boton = useRef<HTMLButtonElement>(null)

  const cerrar = useCallback(() => {
    const panel = document.getElementById(idPanel)
    if (panel?.contains(document.activeElement)) boton.current?.focus()
    setAbierto(false)
  }, [idPanel])

  useEffect(() => {
    if (!abierto) return
    const alTeclear = (e: KeyboardEvent) => e.key === "Escape" && cerrar()
    const alPulsar = (e: MouseEvent) => {
      if (!caja.current?.contains(e.target as Node)) cerrar()
    }
    document.addEventListener("keydown", alTeclear)
    document.addEventListener("click", alPulsar)
    return () => {
      document.removeEventListener("keydown", alTeclear)
      document.removeEventListener("click", alPulsar)
    }
  }, [abierto, cerrar])

  const alternar = () => (abierto ? cerrar() : setAbierto(true))
  return { abierto, caja, boton, cerrar, alternar }
}
