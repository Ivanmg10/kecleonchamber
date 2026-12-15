import { Fragment, type CSSProperties } from "react"
import Link from "next/link"
import type { Condicion } from "@data/tipos"
import { indiceObjetos } from "@/lib/datos"
import type { ClaveJuego } from "@/lib/juegos"
import type { TarjetaEvo, VistaEvo } from "@/lib/pokemon"
import { numero3 } from "@/lib/nombres"
import { imagenObjeto, slugObjetoPorSprite } from "@/lib/objeto"
import { spriteGenerico, spriteJuego } from "@/lib/sprites"
import ChipTipo from "./ChipTipo"
import Icono from "./Icono"
import Sprite from "./Sprite"
import s from "./Evolucion.module.css"

type Props = { vista: VistaEvo; juego: ClaveJuego; actual: string }

function Tarjeta({ tarjeta, juego, actual }: Omit<Props, "vista"> & { tarjeta: TarjetaEvo }) {
  const { slug, nacional, nombre, sprite, tipos } = tarjeta
  return (
    <Link className={s.tarjeta} href={`/${juego}/pokemon/${slug}`}
      aria-current={slug === actual ? "page" : undefined}>
      <Sprite src={spriteJuego(sprite, juego)} respaldo={spriteGenerico(sprite)} alt="" tam={128} className={s.sprite} />
      <span className={s.nombre}><b>{nombre}</b><small>{numero3(nacional)}</small></span>
      {tipos.length > 0 && (
        <span className={s.tipos}>{tipos.map((tipo) => <ChipTipo key={tipo} tipo={tipo} pequeno />)}</span>
      )}
    </Link>
  )
}

function Requisito({ condicion, juego }: { condicion: Condicion; juego: ClaveJuego }) {
  const { objeto, momento, texto } = condicion
  const img = imagenObjeto(objeto, juego)
  const slug = objeto?.sprite ? slugObjetoPorSprite(objeto.sprite, juego, indiceObjetos()) : null
  const contenido = (
    <small className={s.condicion}>
      {objeto && <Sprite src={img?.src ?? null} respaldo={img?.respaldo} silueta="objeto" alt="" tam={30} />}
      {momento && (
        <span className={s.momento} role="img" aria-label={momento === "dia" ? "Día" : "Noche"}>
          <Icono nombre={momento === "dia" ? "sol" : "luna"} />
        </span>
      )}
      {texto}
    </small>
  )
  return slug ? (
    <Link className={s.enlaceObjeto} href={`/${juego}/objetos/${slug}`}>
      {contenido}
    </Link>
  ) : contenido
}

export default function Evolucion({ vista, juego, actual }: Props) {
  const { etapas } = vista
  const tarjeta = (t: TarjetaEvo) => <Tarjeta key={t.slug} tarjeta={t} juego={juego} actual={actual} />
  const [base, ramas] = etapas

  if (vista.modo === "estrella" && etapas.length === 2 && base.length === 1 && ramas.length >= 5) {
    // Elipse más alta que ancha: tarjeta y condición miden ~200px, y en vertical los vecinos laterales no deben pisarse.
    const radio = 230
    const radioY = 260
    const direcciones = ramas.map((_, i) => {
      const angulo = i / ramas.length * 2 * Math.PI - Math.PI / 2
      return { x: Math.cos(angulo), y: Math.sin(angulo) }
    })

    return (
      <div className={s.evo}>
        <div className={s.estrella}>
          <div className={s.centro}>{tarjeta(base[0])}</div>
          <svg className={s.rayos} viewBox="-260 -320 520 640" aria-hidden="true">
            {direcciones.map(({ x, y }, i) => (
              <line key={ramas[i].slug} x1={x * 70} y1={y * 70} x2={x * (radio - 80)} y2={y * (radioY - 80)} />
            ))}
          </svg>
          {ramas.map((rama, i) => (
            <div className={s.satelite} key={rama.slug}
              style={{ "--x": `${direcciones[i].x * radio}px`, "--y": `${direcciones[i].y * radioY}px` } as CSSProperties}>
              {tarjeta(rama)}
              {rama.condicion && <Requisito condicion={rama.condicion} juego={juego} />}
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className={s.evo}>
      <div className={s.fila} data-etapas={etapas.length}>
        {etapas.map((etapa, i) => (
          <Fragment key={i}>
            {i > 0 && (
              <div className={s.columna}>
                {etapa.map(({ slug, condicion }) => (
                  <div className={s.flecha} key={slug}>
                    <Icono nombre="flecha" />
                    {condicion && <Requisito condicion={condicion} juego={juego} />}
                  </div>
                ))}
              </div>
            )}
            <div className={s.columna}>{etapa.map(tarjeta)}</div>
          </Fragment>
        ))}
      </div>
    </div>
  )
}
