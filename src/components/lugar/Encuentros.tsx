import Link from "next/link"
import { Fragment, type ReactNode } from "react"
import type { Encuentro } from "@data/tipos"
import Bloque from "@/components/Bloque"
import Icono from "@/components/Icono"
import Sprite from "@/components/Sprite"
import { indicePorSlug } from "@/lib/datos"
import { nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { type EncuentroAgrupado, ORDEN_CANAS, bandaMetodo, FILAS_METODO_LARGO, gruposEncuentro, tramos, zonasEncuentro } from "@/lib/lugar"
import { CANAS, METODOS_ENCUENTRO, MOMENTOS } from "@/lib/nombres"
import { iconoMenu, iconoObjeto } from "@/lib/sprites"
import ColumnasCentradas from "./ColumnasCentradas"
import FotoZona from "./FotoZona"
import s from "./Encuentros.module.css"

function FilasMetodo({ filas, juego, largo }: {
  filas: EncuentroAgrupado[]; juego: ClaveJuego; largo: boolean
}) {
  const pokemon = indicePorSlug()
  const canasEnFilas = new Set(filas.flatMap(fila => fila.canas))
  const canas = ORDEN_CANAS.filter((cana) => canasEnFilas.has(cana))
  return (
    <>
      {canas.length > 0 && (
        <p className={s.leyendaCanas}>
          {canas.map((cana, i) => {
            const { texto, sprite } = CANAS[cana]
            return (
              <Fragment key={cana}>
                {i > 0 && " · "}
                <span><Sprite src={iconoObjeto(sprite)} alt="" tam={20} />{texto}</span>
              </Fragment>
            )
          })}
        </p>
      )}
      {!largo && (
        <div className={s.titulos} aria-hidden="true"><span>Especie</span><span>Nivel</span><span>Prob.</span></div>
      )}
      <ul className={s.filas} role="list">
        {filas.map(({ slug, nombre, momento, condicion, canas, nivelTexto, porcentaje, porcentajeTexto }, i) => {
          const nacional = slug ? pokemon.get(slug)?.nacional : undefined
          const notas = [momento && MOMENTOS[momento], condicion, porcentaje === null && porcentajeTexto].filter(Boolean).join(" · ")
          const especie = (
            <>
              {nacional !== undefined && <Sprite src={iconoMenu(nacional, juego)} alt="" tam={32} />}
              <span>{nombre}</span>
            </>
          )
          return (
            <li key={i} className={s.encuentro}>
              <span className={s.esp}>
                {slug
                  ? <Link href={`/${juego}/pokemon/${slug}`} className={s.sp}>{especie}</Link>
                  : <span className={s.sp}>{especie}</span>}
                {notas && <small>{notas}</small>}
              </span>
              <span className={s.datos}>
                <span className={s.pr}>
                  <span className="vh">Probabilidad </span>
                  {canas.map(cana => (
                    <span key={cana} className={s.cana} title={CANAS[cana].texto}>
                      <Sprite src={iconoObjeto(CANAS[cana].sprite)} alt={CANAS[cana].texto} tam={24} />
                    </span>
                  ))}
                  {porcentaje !== null ? <span>{porcentaje} %</span> : !canas.length && "—"}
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
    </>
  )
}

export default function Encuentros({ encuentros, encuentrosDelLugar, juego, nombreLugar, imagenesZona }: {
  encuentros: Encuentro[]; encuentrosDelLugar: readonly Encuentro[]; juego: ClaveJuego; nombreLugar: string
  imagenesZona?: Record<string, string>
}) {
  const zonas = zonasEncuentro(encuentros, nombreLugar, encuentrosDelLugar)
  const lista: { ancho: boolean; nodo: ReactNode }[] = zonas ? zonas.map(({ zona, clave, filas, ancha }, i) => {
    const metodos = gruposEncuentro(filas)
    const id = `enc-z${i}`
    const foto = clave !== null && imagenesZona && Object.hasOwn(imagenesZona, clave) ? imagenesZona[clave] : null
    return {
      ancho: ancha,
      nodo: (
        <section key={id} className={ancha ? `${s.zona} ${s.zonaAncha}` : s.zona} aria-labelledby={id}>
          <h3 id={id} className={s.cab}>
            {foto ? <FotoZona nombre={zona} src={foto} /> : zona}
            <span className={s.n}>{metodos.reduce((total, m) => total + m.filas.length, 0)}<span className="vh"> encuentros</span></span>
          </h3>
          <div className={s.metodosZona}>
            {metodos.map(({ metodo, filas: filasMetodo }) => {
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
                  <FilasMetodo filas={filasMetodo} juego={juego} largo={largo} />
                </div>
              )
            })}
          </div>
        </section>
      ),
    }
  }) : gruposEncuentro(encuentros).map(({ metodo, filas }) => {
    const { icono, texto } = METODOS_ENCUENTRO[metodo]
    const banda = bandaMetodo(metodo)
    const largo = filas.length > FILAS_METODO_LARGO
    const id = `enc-${metodo}`
    return {
      ancho: largo,
      nodo: (
        <section key={metodo} className={[s.metodo, banda && s[banda], largo && s.largo].filter(Boolean).join(" ")}
          aria-labelledby={id}>
          <h3 id={id} className={s.cab}>
            <Icono nombre={icono} />{texto}
            <span className={s.n}>{filas.length}<span className="vh"> encuentros</span></span>
          </h3>
          <FilasMetodo filas={filas} juego={juego} largo={largo} />
        </section>
      ),
    }
  })

  return (
    <Bloque titulo={`Encuentros en ${nombreJuego(juego)}`}>
      <div className={s.tramos}>
        {tramos(lista, (e) => e.ancho).map(({ ancho, items }, i) => {
          const nodos = items.map(({ nodo }) => nodo)
          const key = `t${i}`
          return ancho
            ? <Fragment key={key}>{nodos}</Fragment>
            : <ColumnasCentradas key={key} className={s.metodos}>{nodos}</ColumnasCentradas>
        })}
      </div>
    </Bloque>
  )
}
