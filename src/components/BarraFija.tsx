"use client"

import { useLayoutEffect, useRef, type ReactNode } from "react"
import s from "./Barra.module.css"

export default function BarraFija({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const barra = ref.current
    if (!barra) return
    const raiz = document.documentElement
    const companero = window.matchMedia("(max-height:480px)")
    let anterior = window.scrollY
    let cuadro = 0
    let restaurar = 0
    const anclaje = raiz.style.overflowAnchor

    const medir = () => {
      const alto = barra.hasAttribute("data-oculta") ? 0 : barra.offsetHeight
      raiz.style.setProperty("--barra-alto", `${alto}px`)
    }

    const actualizar = () => {
      cuadro = 0
      const y = window.scrollY
      const compacta = y > 24
      if (compacta !== barra.hasAttribute("data-compacta")) {
        // El anclaje del navegador puede cruzar de nuevo el umbral al variar la altura.
        raiz.style.overflowAnchor = "none"
        clearTimeout(restaurar)
        restaurar = window.setTimeout(() => { raiz.style.overflowAnchor = anclaje }, 250)
        barra.toggleAttribute("data-compacta", compacta)
      }
      if (!companero.matches || y < anterior || y <= barra.offsetHeight) {
        barra.removeAttribute("data-oculta")
      } else if (y > anterior) {
        barra.setAttribute("data-oculta", "")
      }
      anterior = y
      medir()
    }

    function programar() {
      if (!cuadro) cuadro = requestAnimationFrame(actualizar)
    }

    actualizar()
    const observador = new ResizeObserver(medir)
    observador.observe(barra)
    window.addEventListener("scroll", programar, { passive: true })
    companero.addEventListener("change", programar)
    return () => {
      cancelAnimationFrame(cuadro)
      clearTimeout(restaurar)
      raiz.style.overflowAnchor = anclaje
      observador.disconnect()
      window.removeEventListener("scroll", programar)
      companero.removeEventListener("change", programar)
      raiz.style.removeProperty("--barra-alto")
    }
  }, [])

  return <header ref={ref} className={s.top}>{children}</header>
}
