"use client"

import { useEffect } from "react"
import { SCRIPT_INICIO } from "@/lib/inicio"

/** Si Next recrea `<html>` en el cliente (404 de rutas de varios segmentos), el script de inicio no llega a ejecutarse: lo repite. */
export default function InicioCliente() {
  useEffect(() => {
    if (document.documentElement.dataset.ed) return
    const script = document.createElement("script")
    script.textContent = SCRIPT_INICIO
    document.head.appendChild(script)
  }, [])
  return null
}
