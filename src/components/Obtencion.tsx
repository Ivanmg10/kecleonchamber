import { Fragment } from "react"
import Link from "next/link"
import type { Obtencion as DatosObtencion } from "@data/tipos"
import { lugaresPorSlug, slugDeLugar } from "@/lib/datos"
import type { ClaveJuego } from "@/lib/juegos"
import { lugarDeObtencion } from "@/lib/lugar"
import { detalleVia, rotuloVia } from "@/lib/via"
import { iconoObjeto } from "@/lib/sprites"
import EnlaceLugar from "./EnlaceLugar"
import Icono from "./Icono"
import Sprite from "./Sprite"
import s from "./Obtencion.module.css"

function IconoMetodo({ rotulo, inicial }: { rotulo: ReturnType<typeof rotuloVia>; inicial: boolean }) {
  const { texto: nombre, icono } = rotulo
  return (
    <span className={s.icono} title={nombre} role="img" aria-label={nombre}>
      {inicial
        ? <Sprite src={iconoObjeto("poke-ball")} alt="" tam={30} />
        : <Icono nombre={icono} />}
    </span>
  )
}

export default function Obtencion({ obtencion, juego }: { obtencion: DatosObtencion; juego: ClaveJuego }) {
  const indice = lugaresPorSlug()
  return (
    <ul className={s.lista} role="list">
      {obtencion.vias.map((via, i) => {
        const { metodo, lugares, condicion, nivel, texto } = via
        const rotulo = rotuloVia(via)
        const detalle = detalleVia(texto, condicion, [...lugares, rotulo.texto])
        return (
          <li key={i} className={rotulo.icono === "hierba" ? s.hierba : undefined}>
            <IconoMetodo rotulo={rotulo} inicial={metodo === "inicial" && rotulo.icono !== "oculto"} />
            <span className={s.via}>
              {rotulo.icono === "oculto" && lugares.length > 0 && <b>{rotulo.texto}</b>}
              <b className={lugares.length === 1 ? s.solo : undefined}>
                {lugares.length ? lugares.map((lugar, i) => {
                  const { href, nombre, imagen } = lugarDeObtencion(lugar, juego, slugDeLugar, indice)
                  return (
                    <Fragment key={i}>
                      {i > 0 && ", "}
                      {href && imagen
                        ? <EnlaceLugar href={href} nombre={nombre} imagen={imagen} />
                        : href ? <Link href={href}>{nombre}</Link> : nombre}
                    </Fragment>
                  )
                }) : rotulo.texto}
              </b>
              {detalle && <small>{detalle}</small>}
            </span>
            {nivel && <span className={s.nivel}>nv. {nivel}</span>}
          </li>
        )
      })}
    </ul>
  )
}
