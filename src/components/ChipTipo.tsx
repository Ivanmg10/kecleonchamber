import type { CSSProperties } from "react"
import type { Tipo } from "@data/tipos"
import { TIPOS } from "@/lib/nombres"
import s from "./ChipTipo.module.css"

export default function ChipTipo({ tipo, pequeno }: { tipo: Tipo; pequeno?: boolean }) {
  const { nombre, color, tinta } = TIPOS[tipo]
  return (
    <span className={pequeno ? `${s.type} ${s.pequeno}` : s.type}
      style={{ "--t": color, "--t-ink": tinta } as CSSProperties}>
      {nombre}
    </span>
  )
}
