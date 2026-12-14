import { Fragment } from "react"
import Link from "next/link"
import Bloque from "@/components/Bloque"
import Sprite from "@/components/Sprite"
import { nombreJuego } from "@/lib/juegos"
import { oscurosPorEntrenador, type FilaOscuroLugar, type JuegoOscuros } from "@/lib/oscuros"
import { iconoMenu } from "@/lib/sprites"
import ColumnasCentradas from "./ColumnasCentradas"
import s from "./OscurosLugar.module.css"

export default function OscurosLugar({ filas, juego, nombreLugar }: {
  filas: FilaOscuroLugar[]; juego: JuegoOscuros; nombreLugar: string
}) {
  const bloques = oscurosPorEntrenador(filas, nombreLugar)
  const visibles = bloques.reduce((total, { filas }) => total + filas.length, 0)
  return (
    <Bloque titulo="Pokémon oscuros" cuenta={`${visibles} en ${nombreJuego(juego)}`}>
      <ColumnasCentradas className={s.metodos}>
        {bloques.map(({ entrenador, donde, filas }, i) => {
          const id = `osc-entrenador-${i}`
          return (
            <section key={id} className={s.metodo} aria-labelledby={id}>
              <h3 id={id} className={s.cab}>
                <span>{entrenador ?? "Sin entrenador"}{donde && <small className={s.donde}>{donde}</small>}</span>
                <span className={s.n}>{filas.length}<span className="vh"> Pokémon</span></span>
              </h3>
              <ul className={s.filas} role="list">
                {filas.map(({ slug, nombre, nacional, aparicion, combates }, j) => {
                  const { nivel, movimientos, texto } = aparicion
                  return (
                    <li key={j}>
                      <Link href={`/${juego}/oscuros/${slug}`} className={s.sp} prefetch={false}>
                        <Sprite src={iconoMenu(nacional, juego)} alt="" tam={32} /><span>{nombre}</span>
                      </Link>
                      {(nivel !== null || movimientos.length > 0) && (
                        <small className={s.detalle}>
                          {nivel !== null && `Nv. ${nivel}`}
                          {movimientos.map(({ slug, nombre }, k) => (
                            <Fragment key={k}>
                              {(nivel !== null || k > 0) && " · "}
                              {slug === null ? <span className={s["mv-shadow"]}>{nombre}</span> : nombre}
                            </Fragment>
                          ))}
                        </small>
                      )}
                      {combates > 1 && <small className={s.detalle}>En {combates} combates</small>}
                      {!aparicion.entrenador && texto && <small className={s.detalle}>{texto}</small>}
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </ColumnasCentradas>
    </Bloque>
  )
}
