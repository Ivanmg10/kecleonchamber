import type { ReactNode } from "react"
import s from "./Bloque.module.css"

type Props = { titulo: string; cuenta?: string; children: ReactNode; id?: string }

export default function Bloque({ titulo, cuenta, children, id }: Props) {
  return (
    <section className={s.block} id={id}>
      {cuenta === undefined ? <h2>{titulo}</h2> : (
        <div className={s.bh}>
          <h2>{titulo}</h2>
          <span className={s.count}>{cuenta}</span>
        </div>
      )}
      {children}
    </section>
  )
}
