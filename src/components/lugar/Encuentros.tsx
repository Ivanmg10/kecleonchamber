import { Fragment } from "react"
import Link from "next/link"
import type { Encuentro } from "@data/tipos"
import Bloque from "@/components/Bloque"
import Icono from "@/components/Icono"
import Sprite from "@/components/Sprite"
import { indicePorSlug } from "@/lib/datos"
import { nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { bandaMetodo, FILAS_METODO_LARGO, gruposEncuentro, zonasEncuentro } from "@/lib/lugar"
import { CANAS, METODOS_ENCUENTRO, MOMENTOS } from "@/lib/nombres"
import { iconoMenu } from "@/lib/sprites"
import s from "./Encuentros.module.css"

function tramosDeCana(filas: Encuentro[]): { cana: Encuentro["cana"]; filas: Encuentro[] }[] {
  const tramos: { cana: Encuentro["cana"]; filas: Encuentro[] }[] = []
  const ordenadas = [...filas.filter(fila => !fila.cana), ...filas.filter(fila => fila.cana)]
  for (const fila of ordenadas) {
    const anterior = tramos.at(-1)
    if (anterior && anterior.cana === fila.cana) anterior.filas.push(fila)
    else tramos.push({ cana: fila.cana, filas: [fila] })
  }
  return tramos
}

function FilasMetodo({ filas, juego, largo, subtitulo: Subtitulo }: {
  filas: Encuentro[]; juego: ClaveJuego; largo: boolean; subtitulo: "h4" | "h5"
}) {
  const pokemon = indicePorSlug()
  return (
    <>
      {!largo && (
        <div className={s.titulos} aria-hidden="true"><span>Especie</span><span>Nivel</span><span>Prob.</span></div>
      )}
      {tramosDeCana(filas).map(({ cana, filas: tramo }, i) => (
        <Fragment key={i}>
          {cana && <Subtitulo className={s.sub}>{CANAS[cana].texto}</Subtitulo>}
          <ul className={s.filas} role="list">
            {tramo.map(({ slug, nombre, momento, condicion, nivelTexto, porcentaje, porcentajeTexto }, j) => {
              const nacional = slug ? pokemon.get(slug)?.nacional : undefined
              const notas = [momento && MOMENTOS[momento], condicion].filter(Boolean).join(" · ")
              const especie = (
                <>
                  {nacional !== undefined && <Sprite src={iconoMenu(nacional, juego)} alt="" tam={32} />}
                  <span>{nombre}</span>
                </>
              )
              return (
                <li key={j} className={s.encuentro}>
                  <span className={s.esp}>
                    {slug
                      ? <Link href={`/${juego}/pokemon/${slug}`} className={s.sp}>{especie}</Link>
                      : <span className={s.sp}>{especie}</span>}
                    {notas && <small>{notas}</small>}
                  </span>
                  <span className={s.datos}>
                    <span className={s.pr}>
                      <span className="vh">Probabilidad </span>{porcentaje === null ? porcentajeTexto : `${porcentaje} %`}
                    </span>
                    <span className={s.lv}>
                      <span className="vh">Nivel </span>
                      {/^\d/.test(nivelTexto.replaceAll("\u00a0", " ")) && <span className={s.nv} aria-hidden="true">nv. </span>}
                      {nivelTexto}
                    </span>
                  </span>
                </li>
              )
            })}
          </ul>
        </Fragment>
      ))}
    </>
  )
}

export default function Encuentros({ encuentros, encuentrosDelLugar, juego, nombreLugar }: {
  encuentros: Encuentro[]; encuentrosDelLugar: readonly Encuentro[]; juego: ClaveJuego; nombreLugar: string
}) {
  const zonas = zonasEncuentro(encuentros, nombreLugar, encuentrosDelLugar)
  return (
    <Bloque titulo={`Encuentros en ${nombreJuego(juego)}`}>
      <div className={s.metodos}>
        {zonas ? zonas.map(({ zona, filas, ancha }, i) => {
          const id = `enc-z${i}`
          return (
            <section key={id} className={ancha ? `${s.zona} ${s.zonaAncha}` : s.zona} aria-labelledby={id}>
              <h3 id={id} className={s.cab}>
                {zona}
                <span className={s.n}>{filas.length}<span className="vh"> encuentros</span></span>
              </h3>
              <div className={s.metodosZona}>
                {gruposEncuentro(filas).map(({ metodo, filas: filasMetodo }) => {
                  const { icono, texto } = METODOS_ENCUENTRO[metodo]
                  const banda = bandaMetodo(metodo)
                  const largo = ancha && filasMetodo.length > FILAS_METODO_LARGO
                  const idMetodo = `${id}-${metodo}`
                  return (
                    <div key={metodo} className={[s.bandaMetodo, banda && s[banda], largo && s.largo].filter(Boolean).join(" ")}
                      role="group" aria-labelledby={idMetodo}>
                      <h4 id={idMetodo} className={s.subMetodo}>
                        <Icono nombre={icono} />{texto}
                        <span className={s.n}>{filasMetodo.length}<span className="vh"> encuentros</span></span>
                      </h4>
                      <FilasMetodo filas={filasMetodo} juego={juego} largo={largo} subtitulo="h5" />
                    </div>
                  )
                })}
              </div>
            </section>
          )
        }) : gruposEncuentro(encuentros).map(({ metodo, filas }) => {
          const { icono, texto } = METODOS_ENCUENTRO[metodo]
          const banda = bandaMetodo(metodo)
          const largo = filas.length > FILAS_METODO_LARGO
          const id = `enc-${metodo}`
          return (
            <section key={metodo} className={[s.metodo, banda && s[banda], largo && s.largo].filter(Boolean).join(" ")}
              aria-labelledby={id}>
              <h3 id={id} className={s.cab}>
                <Icono nombre={icono} />{texto}
                <span className={s.n}>{filas.length}<span className="vh"> encuentros</span></span>
              </h3>
              <FilasMetodo filas={filas} juego={juego} largo={largo} subtitulo="h4" />
            </section>
          )
        })}
      </div>
    </Bloque>
  )
}
