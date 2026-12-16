"use client"

import { Fragment, useLayoutEffect, useRef, useState } from "react"
import Link from "next/link"
import cab from "@/components/CabeceraRegistro.module.css"
import Caracteristicas from "@/components/Caracteristicas"
import ChipTipo from "@/components/ChipTipo"
import Icono from "@/components/Icono"
import Sprite from "@/components/Sprite"
import type { ClaveJuego } from "@/lib/juegos"
import { numero3 } from "@/lib/nombres"
import type { EntradaPokedex } from "@/lib/pokedex"
import { iconoMenu, spriteGenerico, spriteJuego } from "@/lib/sprites"
import s from "./Pokedex.module.css"

type Props = {
  entrada: EntradaPokedex
  dex: "regional" | "nacional"
  juego: ClaveJuego
  hoja: boolean
  elegir: (nacional: number) => void
}

export default function PanelPokemon({ entrada, dex, juego, hoja, elegir }: Props) {
  const [abierta, setAbierta] = useState(false)
  const panel = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    if (hoja && abierta) panel.current?.scrollIntoView({ block: "nearest" })
  }, [hoja, abierta])

  const { nacional, regional, nombre, sprite, categoria, tipos, obtencion, stats, evolucion, atributos, slug } = entrada
  const imagen = <Sprite src={spriteJuego(sprite, juego)} respaldo={spriteGenerico(sprite)} tam={hoja ? 64 : 128} alt="" />
  const descripcion = <p className={s.categoria}>Pokémon {categoria}</p>

  return (
    <aside ref={panel} className={hoja ? s.hoja : s.panel} aria-live="polite">
      <div className={s.resumen}>
        {hoja ? imagen : <div className={cab.dex}>{imagen}</div>}
        <div className={s.titulos}>
          <div className={s.numeros}>
            {dex === "regional" && regional !== null && `${numero3(regional)} · nac. `}{numero3(nacional)}
          </div>
          <h2>{nombre}</h2>
          {!hoja && descripcion}
          <div className={s.chips}>{tipos.map(t => <ChipTipo key={t} tipo={t} pequeno />)}</div>
          {hoja && <p className={s.primera}>{obtencion[0]?.texto}</p>}
        </div>
        {hoja && (
          <button type="button" aria-expanded={abierta} onClick={() => setAbierta(!abierta)}>
            {abierta ? "Menos" : "Más"}
          </button>
        )}
      </div>
      {(!hoja || abierta) && (
        <div className={s.detalle}>
          {hoja && descripcion}
          <section>
            <h3>Cómo conseguirlo</h3>
            <ul>
              {obtencion.map(({ texto, condicion }, i) => (
                <li key={i}>{texto}{condicion && <div className={s.condicion}>{condicion}</div>}</li>
              ))}
            </ul>
          </section>
          {stats && (
            <section>
              <h3>Estadísticas base</h3>
              <Caracteristicas stats={stats} compacta />
            </section>
          )}
          {evolucion && (
            <section>
              <h3>Evolución</h3>
              <div className={s.cadena}>
                {evolucion.map((etapa, i) => (
                  <Fragment key={i}>
                    {i > 0 && <span aria-hidden="true">→</span>}
                    <div className={s.etapa}>
                      {etapa.map(t => (
                        <button key={t.nacional} type="button" aria-current={t.nacional === nacional || undefined}
                          onClick={() => elegir(t.nacional)}>
                          <Sprite src={iconoMenu(t.nacional, juego)} tam={32} alt="" />
                          {t.nombre}
                        </button>
                      ))}
                    </div>
                  </Fragment>
                ))}
              </div>
              {evolucion.flat().map(t => t.condicion && (
                <div className={s.condicion} key={t.nacional}>{t.nombre}: {t.condicion}</div>
              ))}
            </section>
          )}
          <section>
            <h3>Datos</h3>
            <dl className={s.datos}>
              {atributos.map(({ dt, dd }) => <Fragment key={dt}><dt>{dt}</dt><dd>{dd}</dd></Fragment>)}
            </dl>
          </section>
          <div className={s.pie}>
            <Link href={`/${juego}/pokemon/${slug}`} prefetch={false}>
              Ver ficha de {nombre} <Icono nombre="flecha" />
            </Link>
          </div>
        </div>
      )}
    </aside>
  )
}
