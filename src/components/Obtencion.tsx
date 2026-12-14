import { Fragment } from "react"
import Link from "next/link"
import type { Obtencion as DatosObtencion, Metodo } from "@data/tipos"
import { lugaresPorSlug, slugDeLugar } from "@/lib/datos"
import type { ClaveJuego } from "@/lib/juegos"
import { lugarDeObtencion } from "@/lib/lugar"
import { METODOS } from "@/lib/nombres"
import { iconoObjeto } from "@/lib/sprites"
import EnlaceLugar from "./EnlaceLugar"
import Icono from "./Icono"
import Sprite from "./Sprite"
import s from "./Obtencion.module.css"

function IconoMetodo({ metodo }: { metodo: Metodo }) {
  const nombre = METODOS[metodo]
  return (
    <span className={s.icono} title={nombre} role="img" aria-label={nombre}>
      {metodo === "inicial"
        ? <Sprite src={iconoObjeto("poke-ball")} alt="" tam={30} />
        : <Icono nombre={metodo === "salvaje" ? "hierba" : metodo === "intercambio" ? "intercambio" : "lugar"} />}
    </span>
  )
}

export default function Obtencion({ obtencion, juego }: { obtencion: DatosObtencion; juego: ClaveJuego }) {
  const indice = lugaresPorSlug()
  return (
    <ul className={s.lista} role="list">
      {obtencion.vias.map(({ metodo, lugares, condicion, nivel, texto }, i) => {
        const detalle = condicion || texto
        return (
          <li key={i} className={metodo === "salvaje" ? s.hierba : undefined}>
            <IconoMetodo metodo={metodo} />
            <span className={s.via}>
              <b className={lugares.length === 1 ? s.solo : undefined}>{lugares.length ? lugares.map((lugar, i) => {
                const { href, nombre, imagen } = lugarDeObtencion(lugar, juego, slugDeLugar, indice)
                return (
                  <Fragment key={i}>
                    {i > 0 && ", "}
                    {href && imagen
                      ? <EnlaceLugar href={href} nombre={nombre} imagen={imagen} />
                      : href ? <Link href={href}>{nombre}</Link> : nombre}
                  </Fragment>
                )
              }) : METODOS[metodo]}</b>
              {detalle && <small>{detalle}</small>}
            </span>
            {nivel && <span className={s.nivel}>nv. {nivel}</span>}
          </li>
        )
      })}
    </ul>
  )
}
