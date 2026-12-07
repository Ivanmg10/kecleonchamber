import type { CSSProperties } from "react"
import type { Tipo } from "@data/tipos"
import { TIPOS } from "@/lib/nombres"
import s from "./PuntosTipo.module.css"

const nombres = new Intl.ListFormat("es", { type: "conjunction" })

export default function PuntosTipo({ tipos }: { tipos: Tipo[] }) {
  if (!tipos.length) return null
  return (
    <span className={s.grupo} role="img" aria-label={nombres.format(tipos.map((tipo) => TIPOS[tipo].nombre))}>
      {tipos.map((tipo) => (
        <span key={tipo} className={s.tdot} style={{ "--t": TIPOS[tipo].color } as CSSProperties} />
      ))}
    </span>
  )
}
