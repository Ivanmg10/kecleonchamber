"use client"

import { useCallback, useEffect, useRef, useState } from "react"

/** Abre y cierra un desplegable. Se cierra con Esc, con un clic fuera de `caja` y con `cerrar()`; si el foco estaba en el panel `idPanel`, vuelve al botón. */
export function useDesplegable(idPanel: string, controlado?: { abierto: boolean; fijar: (v: boolean) => void }) {
  const [interno, fijarInterno] = useState(false)
  const abierto = controlado?.abierto ?? interno
  const setAbierto = controlado?.fijar ?? fijarInterno
  const caja = useRef<HTMLDivElement>(null)
  const boton = useRef<HTMLButtonElement>(null)

  const cerrar = useCallback(() => {
    const panel = document.getElementById(idPanel)
    if (panel?.contains(document.activeElement)) boton.current?.focus()
    setAbierto(false)
  }, [idPanel, setAbierto])

  useEffect(() => {
    if (!abierto) return
    const alTeclear = (e: KeyboardEvent) => e.key === "Escape" && cerrar()
    const alPulsar = (e: MouseEvent) => {
      if (!caja.current?.contains(e.target as Node)) cerrar()
    }
    // El clic que abre el panel desde fuera de caja aún puede estar propagándose.
    const timer = setTimeout(() => {
      document.addEventListener("keydown", alTeclear)
      document.addEventListener("click", alPulsar)
    }, 0)
    return () => {
      clearTimeout(timer)
      document.removeEventListener("keydown", alTeclear)
      document.removeEventListener("click", alPulsar)
    }
  }, [abierto, cerrar])

  const alternar = () => (abierto ? cerrar() : setAbierto(true))
  return { abierto, caja, boton, cerrar, alternar }
}
