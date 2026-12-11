import { Fragment } from "react"
import Link from "next/link"
import type { Encuentro } from "@data/tipos"
import Bloque from "@/components/Bloque"
import Icono from "@/components/Icono"
import Sprite from "@/components/Sprite"
import { indicePorSlug } from "@/lib/datos"
import { nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { bandaMetodo, gruposEncuentro } from "@/lib/lugar"
import { CANAS, METODOS_ENCUENTRO, MOMENTOS } from "@/lib/nombres"
import { iconoMenu } from "@/lib/sprites"
import s from "./Encuentros.module.css"

const FILAS_METODO_LARGO = 24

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

export default function Encuentros({ encuentros, juego }: { encuentros: Encuentro[]; juego: ClaveJuego }) {
  const pokemon = indicePorSlug()
  return (
    <Bloque titulo={`Encuentros en ${nombreJuego(juego)}`}>
      <div className={s.metodos}>
        {gruposEncuentro(encuentros).map(({ metodo, filas }) => {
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
              {!largo && (
                <div className={s.titulos} aria-hidden="true"><span>Especie</span><span>Nivel</span><span>Prob.</span></div>
              )}
              {tramosDeCana(filas).map(({ cana, filas: tramo }, i) => (
                <Fragment key={i}>
                  {cana && <h4 className={s.sub}>{CANAS[cana].texto}</h4>}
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
                          <span className={s.lv}>
                            <span className="vh">Nivel </span>
                            {/^\d/.test(nivelTexto.replaceAll("\u00a0", " ")) && <span className={s.nv} aria-hidden="true">nv. </span>}
                            {nivelTexto}
                          </span>
                          <span className={s.pr}>
                            <span className="vh">Probabilidad </span>{porcentaje === null ? porcentajeTexto : `${porcentaje} %`}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                </Fragment>
              ))}
            </section>
          )
        })}
      </div>
    </Bloque>
  )
}
