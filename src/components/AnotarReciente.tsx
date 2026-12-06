"use client"

import { useEffect } from "react"
import { anotar, CLAVE_RECIENTES, leerRecientes, type Reciente } from "@/lib/recientes"

export default function AnotarReciente({ reciente }: { reciente: Reciente }) {
  const { juego, href, nombre, icono } = reciente

  useEffect(() => {
    try {
      const storage = window.localStorage
      const lista = anotar(leerRecientes(storage), { juego, href, nombre, icono })
      storage.setItem(CLAVE_RECIENTES, JSON.stringify(lista))
      window.dispatchEvent(new Event(CLAVE_RECIENTES))
    } catch {
      // La ficha puede abrirse aunque el navegador bloquee el historial local.
    }
  }, [juego, href, nombre, icono])

  return null
}
