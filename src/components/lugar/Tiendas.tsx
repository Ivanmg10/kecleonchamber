import Link from "next/link"
import { genDe } from "@data/enJuego"
import type { Tienda } from "@data/tipos"
import Bloque from "@/components/Bloque"
import Sprite from "@/components/Sprite"
import { indiceMovimientos, objetosPorSlug } from "@/lib/datos"
import { nombreJuego, type ClaveJuego } from "@/lib/juegos"
import { enlaceObjeto, nombreMovimientoLugar } from "@/lib/lugar"
import { precio as formatoPrecio } from "@/lib/nombres"
import { iconoObjeto } from "@/lib/sprites"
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
            {articulos.map(({ slug, nombre, movimientoMt, precio, moneda, precioTexto }, j) => {
              const sprite = slug && objetos.get(slug)?.sprite
              const href = enlaceObjeto(slug, juego)
              const titulo = movimientoMt ? `${nombre} · ${nombreMovimientoLugar(movimientoMt, gen, movimientos)}` : nombre
              return (
                <li key={j}>
                  <span>{sprite && <Sprite src={iconoObjeto(sprite)} alt="" tam={30} />}</span>
                  {href ? <Link href={href}>{titulo}</Link> : <span>{titulo}</span>}
                  <span className={s.precio}>{precio !== null && moneda ? formatoPrecio(precio, moneda) : precioTexto}</span>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </Bloque>
  )
}
