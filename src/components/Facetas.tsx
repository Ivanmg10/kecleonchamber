"use client"

import { useRef, type ReactNode } from "react"
import { useTramo } from "./useTramo"
import s from "./Facetas.module.css"

type Props = { etiqueta: string; children: ReactNode; grupo?: boolean; className?: string }

export default function Facetas({ etiqueta, children, grupo, className }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  useTramo(ref, true)

  const clases = `${s.facetas} tramo${className ? ` ${className}` : ""}`
  return grupo
    ? <div ref={ref} className={clases} role="group" aria-label={etiqueta}>{children}</div>
    : <nav ref={ref} className={clases} aria-label={etiqueta}>{children}</nav>
}
