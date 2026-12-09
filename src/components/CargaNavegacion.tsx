"use client"

import { usePathname, useSearchParams } from "next/navigation"
import { useEffect, useLayoutEffect, useRef } from "react"
import { esperarPagina, TOPE_ESPERA_PAGINA } from "@/lib/esperaPagina"
import { esNavegacionInterna, EVENTO_NAVEGACION } from "@/lib/navegacion"
import s from "./CargaNavegacion.module.css"

export default function CargaNavegacion() {
  const barra = useRef<HTMLDivElement>(null)
  const terminarNavegacion = useRef<(() => void) | null>(null)
  const rutaAnterior = useRef<string | null>(null)
  const pathname = usePathname()
  const consulta = useSearchParams().toString()
  const ruta = `${pathname}?${consulta}`

  useEffect(() => {
    const elemento = barra.current
    if (!elemento) return
    let demora: number | undefined
    let seguridad: number | undefined
    let salida: number | undefined

    function limpiarTemporizadores() {
      window.clearTimeout(demora)
      window.clearTimeout(seguridad)
      window.clearTimeout(salida)
    }

    const terminar = () => {
      if (elemento.dataset.fase === "hecha") return
      limpiarTemporizadores()
      if (elemento.dataset.fase === "va") {
        elemento.dataset.fase = "hecha"
        salida = window.setTimeout(() => { elemento.dataset.fase = "quieta" }, 450)
      } else {
        elemento.dataset.fase = "quieta"
      }
    }

    const empezar = () => {
      limpiarTemporizadores()
      elemento.dataset.fase = "quieta"
      demora = window.setTimeout(() => { elemento.dataset.fase = "va" }, 150)
      seguridad = window.setTimeout(terminar, 10_000)
    }

    function alPulsar(e: MouseEvent) {
      const enlace = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null
      if (e.defaultPrevented || !enlace) return
      let destino: URL
      try {
        destino = new URL(enlace.href)
      } catch {
        return
      }
      const actual = new URL(window.location.href)
      if (esNavegacionInterna(destino, actual, {
        boton: e.button,
        modificadores: e.ctrlKey || e.metaKey || e.shiftKey || e.altKey,
        target: enlace.getAttribute("target"),
        descarga: enlace.hasAttribute("download"),
      })) empezar()
    }

    terminarNavegacion.current = terminar
    document.addEventListener("click", alPulsar, true)
    window.addEventListener(EVENTO_NAVEGACION, empezar)
    return () => {
      document.removeEventListener("click", alPulsar, true)
      window.removeEventListener(EVENTO_NAVEGACION, empezar)
      limpiarTemporizadores()
      elemento.dataset.fase = "quieta"
      terminarNavegacion.current = null
    }
  }, [])

  // Antes de pintar la página nueva: se oculta hasta que tiene sus imágenes y capturas, y la barra termina cuando sale.
  useLayoutEffect(() => {
    if (rutaAnterior.current !== null && rutaAnterior.current !== ruta) {
      esperarPagina(TOPE_ESPERA_PAGINA, () => terminarNavegacion.current?.())
    }
    rutaAnterior.current = ruta
  }, [ruta])

  return <div ref={barra} className={s.barra} data-fase="quieta" aria-hidden="true" />
}
