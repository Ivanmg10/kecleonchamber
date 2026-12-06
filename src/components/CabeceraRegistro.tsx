import type { CSSProperties, ReactNode } from "react"
import type { Tipo } from "@data/tipos"
import { TIPOS } from "@/lib/nombres"
import s from "./CabeceraRegistro.module.css"

type Props = {
  escenario: ReactNode
  tipo?: Tipo
  titulo: string
  secundaria: string
  chips?: ReactNode
  descripcion?: string
  datos: { dt: string; dd: ReactNode }[]
  datosEnCompanero?: boolean
  numero?: string
  rotuloNumero?: string
  ariaNumero?: string
}

export default function CabeceraRegistro({
  escenario, tipo, titulo, secundaria, chips, descripcion, datos, datosEnCompanero, numero, rotuloNumero, ariaNumero,
}: Props) {
  return (
    <section className={datosEnCompanero ? `${s.head} ${s.datosEnCompanero}` : s.head}>
      <div className={`${s.stage} ${tipo ? s.move : s.dex}`}
        style={tipo ? { "--t": TIPOS[tipo].color } as CSSProperties : undefined}>
        {escenario}
      </div>
      <div className={s.main}>
        <h1>{titulo}</h1>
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
