import type { ReactNode } from "react"
import s from "./Facetas.module.css"

export default function Facetas({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return <nav className={s.facetas} aria-label={etiqueta}>{children}</nav>
}
