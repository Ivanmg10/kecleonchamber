import type { CSSProperties } from "react"
import type { Stats } from "@data/tipos"
import s from "./Caracteristicas.module.css"

const filas = [
  ["ps", "PS"], ["ataque", "Ataque"], ["defensa", "Defensa"],
  ["especial", "Especial"], ["ataqueEsp", "At. esp."], ["defensaEsp", "Def. esp."],
  ["velocidad", "Velocidad"],
] as const

export default function Caracteristicas({ stats, compacta }: { stats: Stats; compacta?: boolean }) {
  const barras = filas.flatMap(([clave, nombre]) => {
    const valor = stats[clave]
    return valor === undefined ? [] : [{ clave, nombre, valor }]
  })

  return (
    <dl className={compacta ? s.compacta : s.statbox}>
      {barras.map(({ clave, nombre, valor }) => (
        <div className={s.fila} key={clave}>
          <dt>{nombre}</dt>
          <dd>
            <span>{valor}</span>
            <span className={s.zb} aria-hidden="true">
              <i style={{ "--w": `${valor / 160 * 100}%` } as CSSProperties} />
            </span>
          </dd>
        </div>
      ))}
      {compacta && (
        <div className={s.fila}>
          <dt>Total</dt>
          <dd><span>{barras.reduce((suma, barra) => suma + barra.valor, 0)}</span></dd>
        </div>
      )}
    </dl>
  )
}
