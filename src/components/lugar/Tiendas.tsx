import Entrada from "@/components/Entrada"
import Link from "next/link"
import { genDe } from "@data/enJuego"
import type { Tienda } from "@data/tipos"
import Bloque from "@/components/Bloque"
import Sprite from "@/components/Sprite"
import { indiceMovimientos, objetosPorSlug } from "@/lib/datos"
import { nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { enlaceObjeto, nombreMovimientoLugar } from "@/lib/lugar"
import { precio as formatoPrecio } from "@/lib/nombres"
import { imagenObjeto } from "@/lib/objeto"
import s from "./Tiendas.module.css"

export default function Tiendas({ tiendas, juego }: { tiendas: Tienda[]; juego: ClaveJuego }) {
  const objetos = objetosPorSlug()
  const movimientos = indiceMovimientos()
  const gen = genDe(juego)
  return (
    <Bloque titulo={`Tiendas en ${nombreJuego(juego)}`}>
      {tiendas.map(({ nombre, articulos }, i) => (
        <section key={i}>
          <h3>{nombre}</h3>
          <ul className={s.articulos} role="list">
            {articulos.map(({ slug, nombre, sprite, movimientoMt, precio, moneda, precioTexto }, j) => {
              const img = imagenObjeto(slug ? objetos.get(slug) : { sprite }, juego)
              const href = enlaceObjeto(slug, juego)
              const titulo = movimientoMt ? `${nombre} · ${nombreMovimientoLugar(movimientoMt, gen, movimientos)}` : nombre
              return (
                <Entrada como="li" indice={j} key={j}>
                  <span><Sprite src={img?.src ?? null} respaldo={img?.respaldo} silueta="objeto" alt="" tam={30} /></span>
                  {href ? <Link href={href}>{titulo}</Link> : <span>{titulo}</span>}
                  <span className={s.precio}>{precio !== null && moneda ? formatoPrecio(precio, moneda) : precioTexto}</span>
                </Entrada>
              )
            })}
          </ul>
        </section>
      ))}
    </Bloque>
  )
}
