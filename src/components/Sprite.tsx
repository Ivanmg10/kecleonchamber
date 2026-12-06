"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import s from "./Sprite.module.css"

type Props = { src: string; respaldo?: string; alt: string; tam: number; className?: string }

export default function Sprite(props: Props) {
  return <Imagen key={JSON.stringify([props.src, props.respaldo])} {...props} />
}

function Imagen({ src, respaldo, alt, tam, className }: Props) {
  const [intento, setIntento] = useState<"principal" | "respaldo" | "fallido">("principal")
  const imagen = useRef<HTMLImageElement>(null)
  const siguiente = intento === "principal" && respaldo && respaldo !== src ? "respaldo" : "fallido"
  const clase = className ? `${s.sprite} ${className}` : s.sprite
  const style = { "--tam": `${tam}px` } as CSSProperties

  useEffect(() => {
    const img = imagen.current
    if (img?.complete && img.naturalWidth === 0) setIntento(siguiente)
  }, [intento, siguiente])

  if (intento === "fallido") {
    return <span className={`px-miss ${clase}`} style={style} title="Sin sprite"
      role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={!alt || undefined} />
  }

  return (
    <img key={intento} ref={imagen} className={`px ${clase}`} style={style}
      src={intento === "principal" ? src : respaldo} alt={alt} width={tam} height={tam} loading="lazy"
      onError={() => setIntento(siguiente)} />
  )
}
