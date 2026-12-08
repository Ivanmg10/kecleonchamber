"use client"

import Entrada from "@/components/Entrada"
import { Suspense, useState, type CSSProperties } from "react"
import Link from "next/link"
import Bloque from "@/components/Bloque"
import Sprite from "@/components/Sprite"
import { puedeCriarAntes, type Padre, type ViaPadre } from "@/lib/cria"
import { nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { nombreGrupoHuevo, TIPOS } from "@/lib/nombres"
import type { MovFila } from "@/lib/pokemon"
import { spriteGenerico, spriteJuego } from "@/lib/sprites"
import { MAX_CADENA, rutaDeEtapa, useCadena } from "./Cadena"
import s from "./page.module.css"

type Props = {
  juego: ClaveJuego
  mov: MovFila
  nombres: Record<string, string>
  padres: Padre[]
  pokemon: { slug: string; nombre: string; sprite: string }
}

function nombreVia(via: ViaPadre) {
  switch (via.tipo) {
    case "nivel": return <><small>Nv.</small>{" "}{via.nivel}</>
    case "mt": return via.codigo
    case "tutor": return "Tutor"
    case "huevo": return "Huevo"
  }
}

function comoLoSabe(via: ViaPadre, nombre: string) {
  switch (via.tipo) {
    case "nivel": return `sabe ${nombre} desde el nv. ${via.nivel}`
    case "mt": return `con la ${via.codigo}`
    case "tutor": return "por tutor"
    case "huevo": return "si lo crías antes"
  }
}

function CriarAntes({ juego, movimiento, nombres, actual, padre }: {
  juego: ClaveJuego
  movimiento: string
  nombres: Record<string, string>
  actual: string
  padre: Pick<Padre, "slug" | "nombre">
}) {
  const cadena = useCadena(nombres)
  if (!puedeCriarAntes(padre.slug, actual, cadena)) return null
  const previos = [...cadena.slice(1 - MAX_CADENA), actual]
  return (
    <Link className={s.antes} href={rutaDeEtapa(juego, padre.slug, movimiento, previos)} aria-label={`Criar antes a ${padre.nombre}`}>
      Criar antes
    </Link>
  )
}

export default function Cruce({ juego, mov, nombres, padres, pokemon }: Props) {
  const [elegido, elegir] = useState<string | null>(null)
  const padre = padres.find(({ slug }) => slug === elegido)
  const estilo = { "--t": TIPOS[mov.tipo].color } as CSSProperties
  const cria = <Sprite src={spriteJuego(pokemon.sprite, juego)} respaldo={spriteGenerico(pokemon.sprite)} tam={96} alt="" />

  return (
    <>
      <div className={s.cross} style={estilo} aria-live="polite">
        <div className={s.who}>
          {padre ? (
            <Sprite src={spriteJuego(padre.sprite, juego)} respaldo={spriteGenerico(padre.sprite)} tam={96} alt="" />
          ) : <span className={s.slot}>Elige un padre abajo</span>}
          <b>{padre ? padre.nombre : "Padre"} ♂</b>
          <small>{padre ? comoLoSabe(padre.via, mov.nombre) : `que sepa ${mov.nombre}`}</small>
        </div>
        <span className={s.op} aria-hidden="true">+</span>
        <div className={s.who}>
          {cria}
          <b>{pokemon.nombre} ♀</b>
          <small>de su línea evolutiva</small>
        </div>
        <span className={s.op} aria-hidden="true">=</span>
        <div className={`${s.who} ${s["egg-out"]}`}>
          {cria}
          <b>{pokemon.nombre}</b>
          <small>nace con {mov.nombre}</small>
        </div>
      </div>
      <Bloque titulo="Padres posibles" cuenta={`${padres.length} en ${nombreJuego(juego)}`}>
        <ul className={s.parents} role="list">
          {padres.map(({ slug, sprite, nombre, via, compartidos, otros }, indice) => (
            <Entrada como="li" indice={indice} key={slug}>
              <button type="button" className={s.par} aria-pressed={elegido === slug}
                onClick={() => elegir((actual) => actual === slug ? null : slug)}>
                <Sprite src={spriteJuego(sprite, juego)} respaldo={spriteGenerico(sprite)} tam={64} alt="" />
                <span>
                  <b>{nombre}</b>
                  <small>
                    Grupo {compartidos.map(nombreGrupoHuevo).join(", ")}
                    {otros.length > 0 && ` · también ${otros.map(nombreGrupoHuevo).join(", ")}`}
                  </small>
                </span>
                <span className={s.lv}>{nombreVia(via)}</span>
              </button>
              {via.tipo === "huevo" && (
                <Suspense>
                  <CriarAntes juego={juego} movimiento={mov.slug} nombres={nombres} actual={pokemon.slug} padre={{ slug, nombre }} />
                </Suspense>
              )}
            </Entrada>
          ))}
        </ul>
      </Bloque>
    </>
  )
}
