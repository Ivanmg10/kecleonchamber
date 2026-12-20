"use client"

import { useId, useState } from "react"
import { useMarcas } from "./MarcasProvider"
import type { TipoMarca } from "@/lib/ops"
import s from "./Casilla.module.css"

type Props = { tipo: TipoMarca; clave: string; etiqueta: string; bola?: boolean }

export default function Casilla({ tipo, clave, etiqueta, bola }: Props) {
  const id = useId()
  const [recien, setRecien] = useState(false)
  const { tiene, marcar } = useMarcas()
  const marcada = tiene(tipo, clave)
  return (
    <>
      <input
        id={id}
        type="checkbox"
        className={`vh ${s.chk}`}
        aria-label={etiqueta}
        checked={marcada}
        onChange={(e) => {
          setRecien(e.target.checked)
          marcar(tipo, clave, e.target.checked)
        }}
      />
      <label className={bola ? s.ball : s.box} htmlFor={id} data-marca="" data-recien={(recien && marcada) || undefined}>
        <i>
          {!bola && <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" />
          </svg>}
        </i>
      </label>
    </>
  )
}
