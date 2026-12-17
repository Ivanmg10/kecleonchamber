import { Fragment } from "react"
import Link from "next/link"
import type { ClaveJuego } from "@/lib/juegos"
import CentrarActual from "./CentrarActual"
import Icono from "./Icono"
import TeclasLista from "./TeclasLista"
import Sprite from "./Sprite"
import s from "./ListaLateral.module.css"

export type FilaLateral = {
  clave: string
  href: string
  nombre: string
  icono?: string | "lugar"
  numero?: string
  grupo?: string
}

type Props = { etiqueta: string; filas: FilaLateral[]; actual: string; juego: ClaveJuego }

export default function ListaLateral({ etiqueta, juego, filas, actual }: Props) {
  return (
    <nav className={s.lista} aria-label={etiqueta} tabIndex={-1}>
      <TeclasLista actual={actual} />
      <CentrarActual actual={actual} juego={juego} />
      <h2>{etiqueta} <span>{filas.length}</span></h2>
      <ul role="list">
        {filas.map(({ clave, href, nombre, icono, numero, grupo }, i) => (
          <Fragment key={clave}>
            {grupo && grupo !== filas[i - 1]?.grupo && <li className={s.gr}>{grupo}</li>}
            <li>
              <Link href={href} prefetch={false} aria-current={clave === actual ? "page" : undefined}
                className={numero === undefined ? s.sinNumero : undefined}>
                {icono === "lugar" ? <Icono nombre="lugar" /> :
                  icono ? <Sprite src={icono} tam={32} alt="" /> : <span aria-hidden="true" />}
                {numero !== undefined && <span className={s.numero}>{numero}</span>}
                <span className={s.nombre}>{nombre}</span>
              </Link>
            </li>
          </Fragment>
        ))}
      </ul>
    </nav>
  )
}
