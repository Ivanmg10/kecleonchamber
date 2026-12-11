import { Fragment, type CSSProperties } from "react"
import Link from "next/link"
import type { Encuentro } from "@data/tipos"
import Bloque from "@/components/Bloque"
import Icono from "@/components/Icono"
import Sprite from "@/components/Sprite"
import { indicePorSlug } from "@/lib/datos"
import { nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { bandaMetodo, gruposEncuentro, resumenEncuentro } from "@/lib/lugar"
import { CANAS, METODOS_ENCUENTRO, MOMENTOS, numero3 } from "@/lib/nombres"
import { iconoMenu, iconoObjeto } from "@/lib/sprites"
import s from "./Encuentros.module.css"

export default function Encuentros({ encuentros, juego }: { encuentros: Encuentro[]; juego: ClaveJuego }) {
  const grupos = gruposEncuentro(encuentros)
  const pokemon = indicePorSlug()
  return (
    <Bloque titulo={`Encuentros en ${nombreJuego(juego)}`}>
      <div className={s.quick}>
        {grupos.map(({ metodo, filas }) => {
          const { icono, texto } = METODOS_ENCUENTRO[metodo]
          const banda = bandaMetodo(metodo)
          return (
            <div key={metodo} className={banda ? s[banda] : undefined}>
              <p><Icono nombre={icono} />{texto}</p>
              <ul aria-label={texto}>
                {filas.map(({ slug, nombre, momento, cana, condicion, nivelTexto, porcentaje, porcentajeTexto }, i) => {
                  const nacional = slug ? pokemon.get(slug)?.nacional : undefined
                  const probabilidad = porcentaje === null ? porcentajeTexto : `${porcentaje} %`
                  const condiciones = [cana && CANAS[cana].texto, momento && MOMENTOS[momento], condicion].filter(Boolean).join(" · ")
                  const contenido = (
                    <>
                      {nacional !== undefined && <Sprite src={iconoMenu(nacional, juego)} alt="" tam={32} />}
                      <span>
                        <b>{nombre}</b>
                        <small>
                          {resumenEncuentro(probabilidad, nivelTexto).map((parte, indice) => (
                            <Fragment key={indice}>
                              {indice > 0 && " "}
                              <span>{indice > 0 ? `· ${parte}` : parte}</span>
                            </Fragment>
                          ))}
                        </small>
                        {condiciones && <small>{condiciones}</small>}
                      </span>
                    </>
                  )
                  return (
                    <li key={i}>
                      {slug ? <Link href={`/${juego}/pokemon/${slug}`}>{contenido}</Link> : <span>{contenido}</span>}
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })}
      </div>
      <div className={s["mx-wrap"]}>
        <table className={`${s.mx} ${s.enc1}`}>
          <thead>
            <tr>
              <th scope="col"><span className="vh">Método</span></th>
              <th scope="col">Especie</th><th scope="col">Nivel</th><th scope="col">Probabilidad</th>
            </tr>
          </thead>
          {grupos.map(({ metodo, filas }) => {
            const { icono, texto } = METODOS_ENCUENTRO[metodo]
            const banda = bandaMetodo(metodo)
            return (
              <tbody key={metodo} className={banda ? s[banda] : undefined}>
                {filas.map(({ slug, nombre, momento, cana, condicion, nivelTexto, porcentaje, porcentajeTexto }, i) => {
                  const nacional = slug ? pokemon.get(slug)?.nacional : undefined
                  const canaPesca = cana ? CANAS[cana] : null
                  return (
                    <tr key={i}>
                      <th scope="row" className={s.meth}>
                        {canaPesca ? <Sprite src={iconoObjeto(canaPesca.sprite)} alt={canaPesca.texto} tam={30} />
                          : <Icono nombre={icono} titulo={texto} />}
                        {texto}
                        {momento && <small>{MOMENTOS[momento]}</small>}
                        {condicion && <small>{condicion}</small>}
                      </th>
                      <td>
                        {slug ? (
                          <Link href={`/${juego}/pokemon/${slug}`} className={s.sp}>
                            {nacional !== undefined && <Sprite src={iconoMenu(nacional, juego)} alt="" tam={32} />}
                            <span>{nombre}{nacional !== undefined && <small>{numero3(nacional)}</small>}</span>
                          </Link>
                        ) : nombre}
                      </td>
                      <td className={s.lv}>{nivelTexto}</td>
                      <td className={s.pr}>
                        {porcentaje === null ? porcentajeTexto : (
                          <span className={s.rate}>
                            <b>{porcentaje} %</b>
                            <i aria-hidden="true" style={{ "--w": `${porcentaje}%` } as CSSProperties} />
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            )
          })}
        </table>
      </div>
    </Bloque>
  )
}
