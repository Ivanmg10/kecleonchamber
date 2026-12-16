"use client"

import { Fragment, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react"
import Link from "next/link"
import cab from "@/components/CabeceraRegistro.module.css"
import Caracteristicas from "@/components/Caracteristicas"
import Tipos from "@/components/Tipos"
import EnlaceLugar from "@/components/EnlaceLugar"
import Icono from "@/components/Icono"
import Sprite from "@/components/Sprite"
import type { ClaveJuego } from "@/lib/juegos"
import { numero3 } from "@/lib/nombres"
import type { EntradaPokedex } from "@/lib/pokedex"
import { iconoMenu, spriteGenerico, spriteJuego } from "@/lib/sprites"
import s from "./Pokedex.module.css"

type Props = {
  entrada: EntradaPokedex | null
  cerrar: () => void
  escapar: (evento: KeyboardEvent) => void
  dex: "regional" | "nacional"
  juego: ClaveJuego
  hoja: boolean
  elegir: (nacional: number) => void
}

export default function PanelPokemon({ entrada, dex, juego, hoja, elegir, cerrar, escapar }: Props) {
  const [abierta, setAbierta] = useState(false)
  const panel = useRef<HTMLElement>(null)

  // Conserva el contenido durante la transición de salida.
  const [ultima, setUltima] = useState(entrada)
  if (entrada && entrada !== ultima) setUltima(entrada)
  if (!entrada && abierta) setAbierta(false)
  const actual = entrada ?? ultima

  useLayoutEffect(() => {
    if (panel.current) panel.current.scrollTop = 0
  }, [entrada?.nacional])

  return (
    <aside ref={panel} data-panel-pokedex className={hoja ? s.hoja : s.panel} role="region" tabIndex={-1} aria-label={actual?.nombre}
      hidden={!entrada} inert={!entrada} onKeyDown={escapar} aria-live="polite">
      {actual && <Contenido entrada={actual} dex={dex} juego={juego} hoja={hoja}
        elegir={numero => { panel.current?.focus({ preventScroll: true }); elegir(numero) }}
        cerrar={cerrar} abierta={abierta} alternar={() => setAbierta(!abierta)} />}
    </aside>
  )
}

function Contenido({ entrada, dex, juego, hoja, elegir, cerrar, abierta, alternar }:
  Omit<Props, "entrada" | "escapar"> & { entrada: EntradaPokedex; abierta: boolean; alternar: () => void }) {
  const { nacional, regional, nombre, sprite, categoria, tipos, obtencion, stats, evolucion, atributos, slug } = entrada
  const imagen = <Sprite src={spriteJuego(sprite, juego)} respaldo={spriteGenerico(sprite)} tam={hoja ? 64 : 128} alt="" />
  const descripcion = <p className={s.categoria}>Pokémon {categoria}</p>

  return (
    <div key={nacional} className="entra-bloques">
      <div className={s.resumen}>
        <Link href={`/${juego}/pokemon/${slug}`} prefetch={false} className={hoja ? s.imagen : `${cab.dex} ${s.imagen}`}
          aria-label={`Ver ficha de ${nombre}`}>{imagen}</Link>
        <div className={s.titulos}>
          <div className={s.numeros}>
            {dex === "regional" && regional !== null && `${numero3(regional)} · nac. `}{numero3(nacional)}
          </div>
          <h2>{nombre}</h2>
          {!hoja && descripcion}
          <div className={s.chips}><Tipos tipos={tipos} pequeno /></div>
          {hoja && <p className={s.primera}>{obtencion[0]?.texto}</p>}
        </div>
        {hoja && (
          <button type="button" aria-expanded={abierta} onClick={alternar}>
            {abierta ? "Menos" : "Más"}
          </button>
        )}
        <button type="button" className={s.cerrar} aria-label="Cerrar ficha" onClick={cerrar}>
          <Icono nombre="cerrar" />
        </button>
      </div>
      {(!hoja || abierta) && (
        <div className={`${s.detalle} entra-bloques`}>
          {hoja && descripcion}
          <section>
            <h3>Cómo conseguirlo</h3>
            <ul>
              {obtencion.map(({ texto, condicion, metodo, lugares, nivel }, i) => (
                <li key={i}>
                  {lugares ? <>
                    {metodo} · {lugares.map((lugar, j) => (
                      <Fragment key={j}>
                        {j > 0 && ", "}
                        {lugar.href && lugar.imagen
                          ? <EnlaceLugar href={lugar.href} nombre={lugar.nombre} imagen={lugar.imagen} prefetch={false} />
                          : lugar.href ? <Link href={lugar.href} prefetch={false}>{lugar.nombre}</Link> : lugar.nombre}
                      </Fragment>
                    ))}{nivel && ` · nv. ${nivel}`}
                  </> : texto}
                  {condicion && <div className={s.condicion}>{condicion}</div>}
                </li>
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
              {atributos.map(({ dt, dd }) => <div key={dt}><dt>{dt}</dt><dd>{dd}</dd></div>)}
            </dl>
          </section>
          <div className={s.pie}>
            <Link href={`/${juego}/pokemon/${slug}`} prefetch={false}>
              Ver ficha de {nombre} <Icono nombre="flecha" />
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
