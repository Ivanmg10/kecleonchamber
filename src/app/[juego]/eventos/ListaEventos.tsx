"use client"

import Link from "next/link"
import { useState, type ReactElement } from "react"
import type { RegionEvento } from "@data/tipos"
import Facetas from "@/components/Facetas"
import s from "./ListaEventos.module.css"

type Faceta = { clave: RegionEvento; nombre: string; faceta: string }
type Fila = { ticket: boolean; regiones: RegionEvento[]; href: string; contenido: ReactElement }
type Props = { juego: string; facetas: Faceta[]; conJuego: Fila[]; sinJuego: Fila[] }

export default function ListaEventos({ juego, facetas, conJuego, sinJuego }: Props) {
  const [region, fijarRegion] = useState<RegionEvento | null>("europa")
  const [filtrado, setFiltrado] = useState(false)
  const elegida = facetas.find(({ clave }) => clave === region)
  const coincide = (fila: Fila) => region === null || fila.regiones.includes(region)
  const con = conJuego.filter(coincide)
  const tickets = con.filter((fila) => fila.ticket)
  const sin = sinJuego.filter(coincide)

  function filtrar(nuevaRegion: RegionEvento | null) {
    if (nuevaRegion === region) return
    fijarRegion(nuevaRegion)
    setFiltrado(true)
  }

  function lista(filas: Fila[]) {
    return (
      <div className={`${s.evlist} entra`} key={region ?? "todas"} data-filtrado={filtrado || undefined}>
        {filas.map(({ href, contenido }) => (
          <Link key={href} href={href} className={s.ev}>
            {contenido}
          </Link>
        ))}
      </div>
    )
  }

  return (
    <>
      <p className={s.sub} aria-live="polite">{con.length + sin.length} eventos{elegida && ` en ${elegida.nombre}`}</p>
      <Facetas grupo etiqueta="Filtrar por región" className={s.toolbar}>
        <button type="button" aria-pressed={region === null} onClick={() => filtrar(null)}>
          Todas
        </button>
        {facetas.map(({ clave, faceta }) => (
          <button key={clave} type="button" aria-pressed={region === clave}
            onClick={() => filtrar(clave)}>
            {faceta}
          </button>
        ))}
      </Facetas>
      {elegida && !con.length && !sin.length && (
        <p className="state" role="status">Ningún evento de {juego} se repartió en {elegida.nombre}.</p>
      )}
      {tickets.length > 0 ? (
        <>
          <section className={s.grupo}>
            <h2>Repartos</h2>
            {lista(con.filter((fila) => !fila.ticket))}
          </section>
          <section className={s.grupo}>
            <h2>Tickets</h2>
            {lista(tickets)}
          </section>
        </>
      ) : con.length > 0 && lista(con)}
      {sin.length > 0 && (
        <section className={s.sinJuego}>
          <h2>Sin juego indicado en origen</h2>
          {lista(sin)}
        </section>
      )}
    </>
  )
}
