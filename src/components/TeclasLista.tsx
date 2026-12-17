"use client"

import { useEffect, useRef } from "react"

export default function TeclasLista({ actual }: { actual?: string }) {
  const punto = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const lista = punto.current?.parentElement
    if (!lista) return

    const todos = Array.from(lista.querySelectorAll("a"))
    const parada = Math.max(0, todos.findIndex(a => a.getAttribute("aria-current") === "page"))
    todos.forEach((a, i) => { a.tabIndex = i === parada ? 0 : -1 })

    const mover = (evento: KeyboardEvent) => {
      const enlace = evento.target
      if (!(enlace instanceof HTMLAnchorElement)) return
      const enlaces = Array.from(lista.querySelectorAll("a"))
      const i = enlaces.indexOf(enlace)
      let destino: number
      switch (evento.key) {
        case "ArrowDown": destino = Math.min(i + 1, enlaces.length - 1); break
        case "ArrowUp": destino = Math.max(i - 1, 0); break
        case "Home": destino = 0; break
        case "End": destino = enlaces.length - 1; break
        default: return
      }
      evento.preventDefault()
      enlaces.forEach((a, indice) => { a.tabIndex = indice === destino ? 0 : -1 })
      enlaces[destino].focus()
    }

    lista.addEventListener("keydown", mover)
    return () => lista.removeEventListener("keydown", mover)
  }, [actual])

  return <span ref={punto} hidden />
}
