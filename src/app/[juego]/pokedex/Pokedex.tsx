"use client"

import { useState } from "react"
import Link from "next/link"
import type { Gen, Tipo } from "@data/tipos"
import Facetas from "@/components/Facetas"
import PuntosTipo from "@/components/PuntosTipo"
import Sprite from "@/components/Sprite"
import Casilla from "@/components/marcas/Casilla"
import { useMarcas } from "@/components/marcas/MarcasProvider"
import { nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { numero3, ORDINALES, TIPOS } from "@/lib/nombres"
import type { FilaDex } from "@/lib/pokemon"
import { iconoMenu } from "@/lib/sprites"
import s from "./Pokedex.module.css"

type Props = { juego: ClaveJuego; filas: FilaDex[]; tipos: Tipo[]; maximo: number; gen: Gen }

export default function Pokedex({ juego, filas, tipos, maximo, gen }: Props) {
  const [filtro, setFiltro] = useState<Tipo | null>(null)
  const [filtrado, setFiltrado] = useState(false)
  const { tiene } = useMarcas()
  const filasConCaptura = filas.map((fila) => ({ ...fila, capturado: tiene("captura", String(fila.nacional)) }))
  const capturas = filasConCaptura.filter(({ capturado }) => capturado).length
  const visibles = filasConCaptura.filter((fila) => !filtro || fila.tipos.includes(filtro))
  const edicion = nombreJuego(juego)

  function filtrar(nuevoFiltro: Tipo | null) {
    if (nuevoFiltro === filtro) return
    setFiltro(nuevoFiltro)
    setFiltrado(true)
  }

  return (
    <main className={s.page}>
      <h1>Pokédex nacional</h1>
      <p className={s.sub}>{capturas} de {maximo} · {edicion}</p>
      <div className={s.filtros}>
        <Facetas etiqueta="Filtrar por tipo">
          <button type="button" aria-pressed={filtro === null}
            onClick={(e) => { filtrar(null); e.currentTarget.focus() }}>Todos</button>
          {tipos.map((tipo) => (
            <button type="button" key={tipo} aria-pressed={filtro === tipo}
              onClick={(e) => { filtrar(tipo); e.currentTarget.focus() }}>
              <span className={s.punto} style={{ backgroundColor: TIPOS[tipo].color }} aria-hidden="true" />
              {TIPOS[tipo].nombre}
            </button>
          ))}
        </Facetas>
      </div>
      <div className={`${s.dexgrid} entra`} key={filtro ?? "todos"} data-filtrado={filtrado || undefined}>
        {visibles.map(({ slug, nacional, nombre, tipos, capturado }) => (
          <div className={capturado ? `${s.dexrow} ${s.done}` : s.dexrow} key={slug}>
            <Casilla tipo="captura" clave={String(nacional)} etiqueta={`Capturado: ${nombre}`} bola />
            <Sprite src={iconoMenu(nacional, juego)} tam={32} alt="" />
            <span className={s.numero}>{numero3(nacional)}</span>
            <Link href={`/${juego}/pokemon/${slug}`} title={nombre} prefetch={false}>{nombre}</Link>
            <PuntosTipo tipos={tipos} />
          </div>
        ))}
      </div>
      {filtro && !visibles.length && (
        <div className="state" role="status">
          <b>Sin resultados</b>
          Ningún Pokémon de {edicion} es de tipo {TIPOS[filtro].nombre}.
        </div>
      )}
      <p className="foot">
        Datos: WikiDex (CC BY-SA 3.0). Nombres y tipos de la {ORDINALES[gen]} generación. Iconos: PokeAPI.
        {" "}Las capturas se guardan con tu clave, una lista por juego.
      </p>
    </main>
  )
}
