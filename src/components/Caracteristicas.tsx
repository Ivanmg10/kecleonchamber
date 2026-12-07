import type { CSSProperties } from "react"
import type { Stats } from "@data/tipos"
import s from "./Caracteristicas.module.css"

const filas = [
  ["ps", "PS"], ["ataque", "Ataque"], ["defensa", "Defensa"],
  ["especial", "Especial"], ["ataqueEsp", "At. esp."], ["defensaEsp", "Def. esp."],
  ["velocidad", "Velocidad"],
] as const

export default function Caracteristicas({ stats }: { stats: Stats }) {
  return (
    <dl className={s.statbox}>
      {filas.map(([clave, nombre]) => {
        const valor = stats[clave]
        if (valor === undefined) return null
        return (
          <div className={s.fila} key={clave}>
            <dt>{nombre}</dt>
            <dd>
              <span>{valor}</span>
              <span className={s.zb} aria-hidden="true">
                <i style={{ "--w": `${valor / 160 * 100}%` } as CSSProperties} />
              </span>
            </dd>
          </div>
        )
      })}
    </dl>
  )
}
