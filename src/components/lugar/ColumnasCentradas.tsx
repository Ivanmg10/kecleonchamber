"use client"

import { useEffect, useRef, type ReactNode } from "react"

export default function ColumnasCentradas({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    const padre = el?.parentElement
    if (!el || !padre) return

    const medir = () => {
      el.style.maxInlineSize = ""
      el.style.marginInline = ""
      if (getComputedStyle(el).columnWidth === "auto") return

      const hijos = Array.from(el.children)
      if (!hijos.length || hijos.some((hijo) => getComputedStyle(hijo).columnSpan === "all")) return

      const derecha = Math.max(...hijos.map((hijo) => hijo.getBoundingClientRect().right))
      const usado = derecha - el.getBoundingClientRect().left
      if (usado < el.clientWidth - 1) {
        el.style.maxInlineSize = `${Math.ceil(usado)}px`
        el.style.marginInline = "auto"
      }
    }

    medir()
    let anchoAnterior: number | undefined
    const observador = new ResizeObserver(([entrada]) => {
      const ancho = entrada.contentRect.width
      if (ancho === anchoAnterior) return
      anchoAnterior = ancho
      medir()
    })
    observador.observe(padre)
    document.fonts.addEventListener("loadingdone", medir)
    return () => {
      observador.disconnect()
      document.fonts.removeEventListener("loadingdone", medir)
    }
  }, [])

  return <div ref={ref} className={className}>{children}</div>
}
