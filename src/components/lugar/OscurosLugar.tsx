import { Fragment } from "react"
import Link from "next/link"
import Bloque from "@/components/Bloque"
import Sprite from "@/components/Sprite"
import { nombreJuego } from "@/lib/juegos"
import { nombreEntrenador, type Aparicion, type JuegoOscuros, type Oscuro } from "@/lib/oscuros"
import { iconoMenu } from "@/lib/sprites"
import s from "./OscurosLugar.module.css"

export default function OscurosLugar({ filas, juego }: {
  filas: (Pick<Oscuro, "slug" | "nombre" | "nacional"> & { aparicion: Aparicion })[]; juego: JuegoOscuros
}) {
  const colosseum = juego === "colosseum"
  const columnas = colosseum
    ? ["Pokémon", "Entrenador", "Dónde", "Movimientos"]
    : ["Pokémon", "Nivel", "Se arrebata a", "Dónde"]
  return (
    <Bloque titulo="Pokémon oscuros" cuenta={`${filas.length} en ${nombreJuego(juego)}`}>
      <div className={s["mx-wrap"]}>
        <table className={`${s.mx} ${s.plain}`} aria-label="Pokémon oscuros">
          <thead><tr>{columnas.map((columna) => <th key={columna} scope="col">{columna}</th>)}</tr></thead>
          <tbody>
            {filas.map(({ slug, nombre, nacional, aparicion }, i) => {
              const { entrenador, lugarNombre, movimientos, nivel } = aparicion
              const nombreCompleto = entrenador ? nombreEntrenador(entrenador) : <span className={s.mut}>Sin datos en origen</span>
              return (
                <tr key={`${slug}-${i}`}>
                  <th scope="row">
                    <Link href={`/${juego}/oscuros/${slug}`} className={s.sp} prefetch={false}>
                      <Sprite src={iconoMenu(nacional, juego)} alt="" tam={32} />{nombre}
                    </Link>
                  </th>
                  {colosseum ? <>
                    <td>{nombreCompleto}</td>
                    <td>{lugarNombre}</td>
                    <td>
                      {movimientos.length ? movimientos.map(({ slug, nombre }, j) => (
                        <Fragment key={j}>
                          {j > 0 && " · "}
                          {slug ? nombre : <span className={s["mv-shadow"]}>{nombre}</span>}
                        </Fragment>
                      )) : <span className={s.mut}>—</span>}
                    </td>
                  </> : <>
                    <td className={s.mono}>{nivel ?? <span className={s.mut}>—</span>}</td>
                    <td>{nombreCompleto}</td>
                    <td>{lugarNombre}</td>
                  </>}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Bloque>
  )
}
