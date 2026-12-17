"use client"

import { useSelectedLayoutSegments } from "next/navigation"
import s from "./SaltarFicha.module.css"

export default function SaltarFicha() {
  const segmentos = useSelectedLayoutSegments()
  if (segmentos.length !== 2 || !["pokemon", "lugares"].includes(segmentos[0])) return null
  return <a href="#ficha" className={s.saltar}>Ir a la ficha</a>
}
