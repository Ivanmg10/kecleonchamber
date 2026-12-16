import type { CSSProperties } from "react"
import type { Tipo } from "@data/tipos"
import { TIPOS } from "@/lib/nombres"
import s from "./ChipTipo.module.css"

export default function ChipTipo({ tipo, pequeno, plano }: {
  tipo: Tipo; pequeno?: boolean; plano?: boolean
}) {
  const { nombre, color, tinta } = TIPOS[tipo]
  return (
    <span className={[s.type, pequeno && s.pequeno, plano && s.plano].filter(Boolean).join(" ")}
      style={{ "--t": color, "--t-ink": tinta } as CSSProperties}>
      {nombre}
    </span>
  )
}
