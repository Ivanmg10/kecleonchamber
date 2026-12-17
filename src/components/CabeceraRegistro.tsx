import type { CSSProperties, ReactNode } from "react"
import type { Tipo } from "@data/tipos"
import { TIPOS } from "@/lib/nombres"
import s from "./CabeceraRegistro.module.css"

type Props = {
  escenario: ReactNode
  tipo?: Tipo
  variante?: "dex" | "move" | "map" | "shadow" | "item"
  titulo: string
  secundaria: string
  chips?: ReactNode
  descripcion?: string
  datos: { dt: string; dd: ReactNode }[]
  datosEnCompanero?: boolean
  companero?: ReactNode
  numeroEnCompanero?: boolean
  numero?: string
  rotuloNumero?: string
  ariaNumero?: string
}

export default function CabeceraRegistro({
  escenario, tipo, variante = tipo ? "move" : "dex", titulo, secundaria, chips, descripcion, datos,
  datosEnCompanero, companero, numeroEnCompanero = true, numero, rotuloNumero, ariaNumero,
}: Props) {
  const cabecera = [s.head, variante === "map" && s.place, datosEnCompanero && s.datosEnCompanero,
    !numeroEnCompanero && s.sinNumero]
    .filter(Boolean).join(" ")
  const escenarioClase = variante === "item" ? `${s.dex} ${s.item}` : s[variante]
  return (
    <section className={cabecera}>
      <div className={`${s.stage} ${escenarioClase}`}
        style={tipo ? { "--t": TIPOS[tipo].color } as CSSProperties : undefined}>
        {escenario}
      </div>
      <div className={s.main}>
        <h1>{titulo}</h1>
        {companero && <div className={s.companero}>{companero}</div>}
        <p className={s.sub}>{secundaria}</p>
        {chips && <div className={s.chips}>{chips}</div>}
        {descripcion && <p className={s.desc}>{descripcion}</p>}
        {datos.length > 0 && (
          <dl className={s.facts}>
            {datos.map(({ dt, dd }) => <div key={dt}><dt>{dt}</dt><dd>{dd}</dd></div>)}
          </dl>
        )}
      </div>
      {numero && (
        <p className={s.catno}>
          {ariaNumero && <span className="vh">{ariaNumero}</span>}
          <span aria-hidden={ariaNumero ? true : undefined}>{numero}</span>
          {rotuloNumero && <small aria-hidden={ariaNumero ? true : undefined}>{rotuloNumero}</small>}
        </p>
      )}
    </section>
  )
}
