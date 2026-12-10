"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import Icono from "./Icono"
import s from "./Sprite.module.css"

type Props = {
  src: string | null
  respaldo?: string
  alt: string
  tam: number
  className?: string
  silueta?: "objeto" | "entrenador"
}

export default function Sprite(props: Props) {
  return <Imagen key={JSON.stringify([props.src, props.respaldo])} {...props} />
}

function Imagen({ src, respaldo, alt, tam, className, silueta }: Props) {
  const [intento, setIntento] = useState<"principal" | "respaldo" | "fallido">(src === null ? "fallido" : "principal")
  const imagen = useRef<HTMLImageElement>(null)
  const siguiente = intento === "principal" && respaldo && respaldo !== src ? "respaldo" : "fallido"
  const clase = className ? `${s.sprite} ${className}` : s.sprite
  const style = { "--tam": `${tam}px` } as CSSProperties

  useEffect(() => {
    const img = imagen.current
    if (!img) return
    if (!img.complete) img.dataset.cargando = ""
    else if (img.naturalWidth === 0) setIntento(siguiente)
  }, [intento, siguiente])

  if (intento === "fallido") {
    if (silueta) {
      const ic = Math.round(tam * (tam <= 40 ? 0.72 : 0.5))
      return (
        <span className={`sil ${s.sil} ${clase}`} style={{ ...style, "--ic": `${ic}px` } as CSSProperties}
          title="Sin imagen" role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={!alt || undefined}>
          <Icono nombre={silueta} />
        </span>
      )
    }
    return <span className={`px-miss ${clase}`} style={style} title="Sin sprite"
      role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={!alt || undefined} />
  }

  return (
    <img key={intento} ref={imagen} className={`px ${clase}`} style={style}
      src={intento === "principal" ? src ?? undefined : respaldo} alt={alt} width={tam} height={tam} loading="lazy"
      onLoad={({ currentTarget: img }) => {
        if (img.dataset.cargando === undefined) return
        delete img.dataset.cargando
        // Si la página aún espera a sus imágenes, sale ya pintada: sin fundido propio.
        if (document.documentElement.dataset.esperando === undefined) img.dataset.aparece = ""
      }}
      onError={() => setIntento(siguiente)} />
  )
}
