"use client"

import Link from "next/link"
import { useState, type ReactElement } from "react"
import type { RegionEvento } from "@data/tipos"
import Facetas from "@/components/Facetas"
import s from "./ListaEventos.module.css"

type Faceta = { clave: RegionEvento; nombre: string; faceta: string }
type Fila = { regiones: RegionEvento[]; href: string; contenido: ReactElement }
type Props = { juego: string; facetas: Faceta[]; conJuego: Fila[]; sinJuego: Fila[] }

export default function ListaEventos({ juego, facetas, conJuego, sinJuego }: Props) {
  const [region, fijarRegion] = useState<RegionEvento | null>(null)
  const [filtrado, setFiltrado] = useState(false)
  const elegida = facetas.find(({ clave }) => clave === region)
  const coincide = (fila: Fila) => region === null || fila.regiones.includes(region)
  const con = conJuego.filter(coincide)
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
      <Facetas grupo etiqueta="Filtrar por región" className={s.toolbar}>
        <button type="button" aria-pressed={region === null} onClick={() => filtrar(null)}>
          Todas las regiones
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
      {con.length > 0 && lista(con)}
      {sin.length > 0 && (
        <section className={s.sinJuego}>
          <h2>Sin juego indicado en origen</h2>
          {lista(sin)}
        </section>
      )}
    </>
  )
}
