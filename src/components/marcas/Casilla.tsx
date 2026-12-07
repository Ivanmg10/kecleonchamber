"use client"

import { useId } from "react"
import { useMarcas } from "./MarcasProvider"
import type { TipoMarca } from "@/lib/ops"
import s from "./Casilla.module.css"

type Props = { tipo: TipoMarca; clave: string; etiqueta: string; bola?: boolean }

export default function Casilla({ tipo, clave, etiqueta, bola }: Props) {
  const id = useId()
  const { tiene, marcar } = useMarcas()
  return (
    <>
      <input
        id={id}
        type="checkbox"
        className={`vh ${s.chk}`}
        aria-label={etiqueta}
        checked={tiene(tipo, clave)}
        onChange={(e) => marcar(tipo, clave, e.target.checked)}
      />
      <label className={bola ? s.ball : s.box} htmlFor={id}>
        <i>
          {!bola && <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" />
          </svg>}
        </i>
      </label>
    </>
  )
}
