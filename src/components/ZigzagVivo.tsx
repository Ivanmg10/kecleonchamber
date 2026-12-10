"use client"

import { useEffect, useRef } from "react"

export default function ZigzagVivo() {
  const lienzo = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = lienzo.current
    if (!canvas) return
    const contexto = canvas.getContext("2d")
    if (!contexto) return

    const movimientoReducido = window.matchMedia("(prefers-reduced-motion: reduce)")
    let inicio: number | undefined

    const dibujar = (tiempo: number) => {
      fotograma = requestAnimationFrame(dibujar)
      inicio ??= tiempo

      const estilo = getComputedStyle(canvas)
      const ancho = parseFloat(estilo.width)
      const alto = parseFloat(estilo.height)
      if (!(ancho > 0 && alto > 0)) return

      const dpr = window.devicePixelRatio
      const anchoInterno = Math.max(1, Math.round(ancho * dpr))
      const altoInterno = Math.max(1, Math.round(alto * dpr))
      if (canvas.width !== anchoInterno) canvas.width = anchoInterno
      if (canvas.height !== altoInterno) canvas.height = altoInterno

      contexto.setTransform(anchoInterno / ancho, 0, 0, altoInterno / alto, 0, 0)
      contexto.clearRect(0, 0, ancho, alto)
      contexto.strokeStyle = estilo.color
      contexto.lineWidth = alto * 0.31

      const periodo = 2 * alto
      const fase = movimientoReducido.matches ? 0 : ((tiempo - inicio) % 4000) / 4000
      const izquierda = (fase - 2) * periodo
      contexto.beginPath()
      contexto.moveTo(izquierda, alto * 0.75)
      for (let vertice = 1; izquierda + vertice * alto < ancho + periodo; vertice++) {
        contexto.lineTo(izquierda + vertice * alto, alto * (vertice % 2 ? 0.25 : 0.75))
      }
      contexto.stroke()
    }

    let fotograma = requestAnimationFrame(dibujar)
    return () => cancelAnimationFrame(fotograma)
  }, [])

  return <canvas ref={lienzo} aria-hidden="true" />
}
