import Entrada from "@/components/Entrada"
import type { CSSProperties } from "react"
import Link from "next/link"
import type { ClaveJuego } from "@/lib/juegos"
import type { MovFila } from "@/lib/pokemon"
import { CLASES, TIPOS } from "@/lib/nombres"
import { SIMBOLO_CLASE } from "@/lib/catsym"
import orre from "./lugar/OscurosLugar.module.css"
import s from "./TarjetaMovimiento.module.css"

type Props = { indice: number; mov: MovFila; juego: ClaveJuego; izquierda?: { rotulo: string; valor: string }; nota?: string; href?: string }

export default function TarjetaMovimiento({ indice, mov, juego, izquierda, nota, href }: Props) {
  const tipo = TIPOS[mov.tipo]
  const style = { "--t": tipo.color, "--sym": `url("${SIMBOLO_CLASE[mov.clase]}")` } as CSSProperties

  return (
    <Entrada como="li" indice={indice} className={s.tarjeta} style={style}>
      <Link href={href ?? `/${juego}/movimientos/${mov.slug}`} className={s.enlace}>
        {izquierda && <span className={s.pre}><small>{izquierda.rotulo}</small>{izquierda.valor}</span>}
        <span className={s.nombre}><b>{mov.nombre}</b><small>{tipo.nombre} · {CLASES[mov.clase]}</small></span>
        <span className={s.numeros}>
          <span><small>Pot.</small> {mov.potencia ?? "—"}</span>{" · "}
          <span><small>Prec.</small> {mov.precision ?? "—"}</span>{" · "}
          <span><small>PP</small> {mov.pp ?? "—"}</span>
        </span>
        {nota && <small className={s.nota}>{nota}</small>}
      </Link>
    </Entrada>
  )
}

export function TarjetaMovimientoSinEnlace({ indice, nombre, nota, oscuro }: { indice: number; nombre: string; nota: string; oscuro?: boolean }) {
  return (
    <Entrada como="li" indice={indice} className={`${s.tarjeta} ${s.sinEnlace}`}>
      <div className={s.enlace}>
        <span className={s.nombre}><b>{nombre}</b></span>
        {nota && <small className={oscuro ? `${s.nota} ${orre["mv-shadow"]}` : s.nota}>{nota}</small>}
      </div>
    </Entrada>
  )
}
