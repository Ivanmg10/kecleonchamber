import type { Tipo } from "@data/tipos"
import ChipTipo from "./ChipTipo"
import s from "./ChipTipo.module.css"

export default function Tipos({ tipos, pequeno }: { tipos: Tipo[]; pequeno?: boolean }) {
  return (
    <span className={s.par}>
      {tipos.map(t => <ChipTipo key={t} tipo={t} pequeno={pequeno} />)}
    </span>
  )
}
