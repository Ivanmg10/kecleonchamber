"use client"

import { useState, type ReactElement } from "react"
import type { RegionEvento } from "@data/tipos"
import s from "./ListaEventos.module.css"

type Faceta = { clave: RegionEvento; nombre: string; faceta: string }
type Fila = { regiones: RegionEvento[]; enlace: ReactElement }
type Props = { juego: string; facetas: Faceta[]; conJuego: Fila[]; sinJuego: Fila[] }

export default function ListaEventos({ juego, facetas, conJuego, sinJuego }: Props) {
  const [region, fijarRegion] = useState<RegionEvento | null>(null)
  const elegida = facetas.find(({ clave }) => clave === region)
  const coincide = (fila: Fila) => region === null || fila.regiones.includes(region)
  const con = conJuego.filter(coincide)
  const sin = sinJuego.filter(coincide)

  return (
    <>
      <div className={s.toolbar} role="group" aria-label="Filtrar por región">
        <button type="button" className={s.facet} aria-pressed={region === null} onClick={() => fijarRegion(null)}>
          Todas las regiones
        </button>
        {facetas.map(({ clave, faceta }) => (
          <button key={clave} type="button" className={s.facet} aria-pressed={region === clave}
            onClick={() => fijarRegion(clave)}>
            {faceta}
          </button>
        ))}
      </div>
      {elegida && !con.length && !sin.length && (
        <p className="state" role="status">Ningún evento de {juego} se repartió en {elegida.nombre}.</p>
      )}
      {con.length > 0 && <div className={s.evlist}>{con.map(({ enlace }) => enlace)}</div>}
      {sin.length > 0 && (
        <section className={s.sinJuego}>
          <h2>Sin juego indicado en origen</h2>
          <div className={s.evlist}>{sin.map(({ enlace }) => enlace)}</div>
        </section>
      )}
    </>
  )
}
