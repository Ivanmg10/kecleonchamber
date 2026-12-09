import type { CSSProperties } from "react"
import type { Stats } from "@data/tipos"
import s from "./Caracteristicas.module.css"

const filas = [
  ["ps", "PS"], ["ataque", "Ataque"], ["defensa", "Defensa"],
  ["especial", "Especial"], ["ataqueEsp", "At. esp."], ["defensaEsp", "Def. esp."],
  ["velocidad", "Velocidad"],
] as const

export default function Caracteristicas({ stats }: { stats: Stats }) {
  const barras = filas.flatMap(([clave, nombre]) => {
    const valor = stats[clave]
    return valor === undefined ? [] : [{ clave, nombre, valor }]
  })

  return (
    <dl className={s.statbox}>
      {barras.map(({ clave, nombre, valor }, i) => (
        <div className={s.fila} key={clave}>
          <dt>{nombre}</dt>
          <dd>
            <span>{valor}</span>
            <span className={s.zb} aria-hidden="true">
              <i style={{ "--w": `${valor / 160 * 100}%`, "--n": i } as CSSProperties} />
            </span>
          </dd>
        </div>
      ))}
    </dl>
  )
}
